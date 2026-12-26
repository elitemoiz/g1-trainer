import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

/**
 * Pure-Node supersampled SDF rasterizer for crisp, anti-aliased PWA PNG icons.
 * Zero external native dependencies (works cleanly on Windows, macOS, Linux).
 */

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  CRC_TABLE[n] = c >>> 0
}

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const stride = width * 4 + 1
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4)
  }

  const compressed = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ])
}

function sdRoundedBox(px, py, cx, cy, hx, hy, r) {
  const qx = Math.abs(px - cx) - hx + r
  const qy = Math.abs(py - cy) - hy + r
  const ox = Math.max(qx, 0)
  const oy = Math.max(qy, 0)
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax
  const pay = py - ay
  const bax = bx - ax
  const bay = by - ay
  const denom = bax * bax + bay * bay
  const h = denom > 0 ? Math.max(0, Math.min(1, (pax * bax + pay * bay) / denom)) : 0
  return Math.hypot(pax - bax * h, pay - bay * h)
}

// Smooth closed polygon signed distance (exact Euclidean SDF for crisp strokes)
function buildShieldPolygon() {
  const pts = []
  const halfW = 0.56
  const topY = -0.58
  const shoulderY = 0.04
  const bottomY = 0.68
  const cornerR = 0.09

  // Top-left rounded corner
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + (Math.PI / 2) * (i / 8)
    pts.push([-halfW + cornerR + cornerR * Math.cos(a), topY + cornerR + cornerR * Math.sin(a)])
  }
  // Top-right rounded corner
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 8)
    pts.push([halfW - cornerR + cornerR * Math.cos(a), topY + cornerR + cornerR * Math.sin(a)])
  }
  // Right curved taper down to tip
  const steps = 20
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    // Cubic Bezier from (halfW, shoulderY) -> (halfW, 0.38) -> (0.28, 0.58) -> (0, bottomY)
    const mt = 1 - t
    const x =
      mt * mt * mt * halfW +
      3 * mt * mt * t * halfW +
      3 * mt * t * t * 0.28 +
      t * t * t * 0
    const y =
      mt * mt * mt * shoulderY +
      3 * mt * mt * t * 0.36 +
      3 * mt * t * t * 0.57 +
      t * t * t * bottomY
    pts.push([x, y])
  }
  // Left curved taper back up from tip
  for (let i = 1; i <= steps; i++) {
    const t = 1 - i / steps
    const mt = 1 - t
    const x = -(
      mt * mt * mt * halfW +
      3 * mt * mt * t * halfW +
      3 * mt * t * t * 0.28 +
      t * t * t * 0
    )
    const y =
      mt * mt * mt * shoulderY +
      3 * mt * mt * t * 0.36 +
      3 * mt * t * t * 0.57 +
      t * t * t * bottomY
    pts.push([x, y])
  }
  return pts
}

const SHIELD_POLY = buildShieldPolygon()

function sdPolygon(px, py, poly) {
  let minDistSq = Infinity
  let inside = false
  const n = poly.length
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i][0]
    const yi = poly[i][1]
    const xj = poly[j][0]
    const yj = poly[j][1]

    const ex = xj - xi
    const ey = yj - yi
    const wx = px - xi
    const wy = py - yi
    const lenSq = ex * ex + ey * ey
    const t = lenSq > 0 ? Math.max(0, Math.min(1, (wx * ex + wy * ey) / lenSq)) : 0
    const dx = wx - ex * t
    const dy = wy - ey * t
    const dSq = dx * dx + dy * dy
    if (dSq < minDistSq) minDistSq = dSq

    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  const d = Math.sqrt(minDistSq)
  return inside ? -d : d
}

function sdLetterG(x, y) {
  const cx = -0.17
  const cy = -0.02
  const r = 0.20
  const dx = x - cx
  const dy = y - cy
  const angle = Math.atan2(dy, dx)
  const distCircle = Math.abs(Math.hypot(dx, dy) - r)

  const inGap = angle > -0.58 && angle < 0.05
  let d = inGap ? 1e9 : distCircle
  const cap1 = Math.hypot(dx - r * Math.cos(-0.58), dy - r * Math.sin(-0.58))
  const cap2 = Math.hypot(dx - r * Math.cos(0.05), dy - r * Math.sin(0.05))
  d = Math.min(d, cap1, cap2)

  const bar = sdSegment(x, y, cx + 0.01, cy + 0.02, cx + r, cy + 0.02)
  const stem = sdSegment(x, y, cx + r, cy + 0.02, cx + r, cy + 0.19)
  return Math.min(d, bar, stem)
}

function sdDigitOne(x, y) {
  const x0 = 0.25
  const topY = -0.22
  const botY = 0.18
  const stem = sdSegment(x, y, x0, topY, x0, botY)
  const serif = sdSegment(x, y, x0, topY, x0 - 0.11, topY + 0.09)
  const base = sdSegment(x, y, x0 - 0.10, botY, x0 + 0.10, botY)
  return Math.min(stem, serif, base)
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha))
  return [
    bg[0] * (1 - a) + fg[0] * a,
    bg[1] * (1 - a) + fg[1] * a,
    bg[2] * (1 - a) + fg[2] * a,
  ]
}

function renderIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4)
  const samples = 4
  const scale = maskable ? 0.76 : 0.92

  const OBSIDIAN = [14, 15, 17]
  const SURFACE = [22, 24, 28]
  const ELEVATED = [30, 33, 39]
  const BORDER = [42, 46, 55]
  const AMBER = [245, 158, 11]
  const AMBER_LIGHT = [251, 191, 36]
  const INK = [236, 234, 228]

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let rSum = 0
      let gSum = 0
      let bSum = 0

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const ux = ((px + (sx + 0.5) / samples) / size) * 2 - 1
          const uy = ((py + (sy + 0.5) / samples) / size) * 2 - 1

          let col = [...OBSIDIAN]

          if (!maskable) {
            const frameD = sdRoundedBox(ux, uy, 0, 0, 0.89, 0.89, 0.28)
            if (frameD < 0) col = [...SURFACE]
            if (Math.abs(frameD) < 0.015) col = blend(col, BORDER, 0.9)
          } else {
            const rad = Math.hypot(ux, uy)
            if (rad < 0.85) {
              col = blend(col, SURFACE, (1 - rad / 0.85) * 0.8)
            }
          }

          const x = ux / scale
          const y = uy / scale

          const dShield = sdPolygon(x, y, SHIELD_POLY)
          if (dShield < 0) {
            col = [...ELEVATED]
            if (y < -0.35) {
              col = blend(col, AMBER, 0.16)
            }
          }
          if (Math.abs(dShield) < 0.044) {
            col = [...AMBER]
          }

          if (dShield < -0.044 && Math.abs(y + 0.35) < 0.016) {
            col = blend(col, AMBER_LIGHT, 0.55)
          }

          const chevL = sdSegment(x, y, -0.17, 0.44, 0, 0.31)
          const chevR = sdSegment(x, y, 0, 0.31, 0.17, 0.44)
          if (Math.min(chevL, chevR) < 0.032) {
            col = [...AMBER_LIGHT]
          }

          const dText = Math.min(sdLetterG(x, y), sdDigitOne(x, y))
          if (dText < 0.046) {
            col = [...INK]
          }

          rSum += col[0]
          gSum += col[1]
          bSum += col[2]
        }
      }

      const denom = samples * samples
      const idx = (py * size + px) * 4
      rgba[idx] = Math.round(rSum / denom)
      rgba[idx + 1] = Math.round(gSum / denom)
      rgba[idx + 2] = Math.round(bSum / denom)
      rgba[idx + 3] = 255
    }
  }

  return encodePng(size, size, rgba)
}

const outDir = path.resolve(process.cwd(), 'public')
fs.mkdirSync(outDir, { recursive: true })

const targets = [
  { file: 'pwa-192x192.png', size: 192, maskable: false },
  { file: 'pwa-512x512.png', size: 512, maskable: false },
  { file: 'pwa-maskable-512x512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: false },
]

for (const t of targets) {
  const buf = renderIcon(t.size, t.maskable)
  fs.writeFileSync(path.join(outDir, t.file), buf)
  console.log(`Generated public/${t.file} (${t.size}x${t.size}, ${buf.length} bytes)`)
}
