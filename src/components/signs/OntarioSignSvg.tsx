import React, { useId } from 'react'
import { SIGN_BY_ID } from '../../data/signs'

interface OntarioSignSvgProps {
  signId: string
  className?: string
  ariaLabel?: string
}

// Official Ontario Traffic Manual (OTM) colour palette
const C = {
  red: '#D62828',
  green: '#15803D',
  guideGreen: '#047857',
  yellow: '#FACC15',
  orange: '#F97316',
  school: '#D9F93B',
  blue: '#1D4ED8',
  white: '#F8FAFC',
  black: '#111317',
} as const

function DiamondFrame({
  fill,
  children,
}: {
  fill: string
  children: React.ReactNode
}) {
  return (
    <g>
      <rect
        x="32"
        y="32"
        width="136"
        height="136"
        rx="13"
        transform="rotate(45 100 100)"
        fill={fill}
      />
      <rect
        x="41"
        y="41"
        width="118"
        height="118"
        rx="8"
        transform="rotate(45 100 100)"
        fill="none"
        stroke={C.black}
        strokeWidth="5.5"
      />
      {children}
    </g>
  )
}

function SquareRegFrame({
  children,
  borderColor = C.black,
}: {
  children: React.ReactNode
  borderColor?: string
}) {
  return (
    <g>
      <rect
        x="20"
        y="20"
        width="160"
        height="160"
        rx="14"
        fill={C.white}
      />
      <rect
        x="29"
        y="29"
        width="142"
        height="142"
        rx="9"
        fill="none"
        stroke={borderColor}
        strokeWidth="5.5"
      />
      {children}
    </g>
  )
}

function TallRegFrame({
  children,
  borderColor = C.black,
}: {
  children: React.ReactNode
  borderColor?: string
}) {
  return (
    <g>
      <rect
        x="32"
        y="12"
        width="136"
        height="176"
        rx="13"
        fill={C.white}
      />
      <rect
        x="41"
        y="21"
        width="118"
        height="158"
        rx="8"
        fill="none"
        stroke={borderColor}
        strokeWidth="5.5"
      />
      {children}
    </g>
  )
}

function ProhibitionOverlay({
  cx = 100,
  cy = 100,
  r = 52,
  strokeWidth = 12,
}: {
  cx?: number
  cy?: number
  r?: number
  strokeWidth?: number
}) {
  const offset = r * 0.707
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={C.red}
        strokeWidth={strokeWidth}
      />
      <line
        x1={cx - offset}
        y1={cy - offset}
        x2={cx + offset}
        y2={cy + offset}
        stroke={C.red}
        strokeWidth={strokeWidth}
        strokeLinecap="butt"
      />
    </g>
  )
}

function PermissiveOverlay({
  cx = 100,
  cy = 100,
  r = 52,
}: {
  cx?: number
  cy?: number
  r?: number
}) {
  return (
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill="none"
      stroke={C.green}
      strokeWidth="12"
    />
  )
}

function CurbDoubleArrow({ y = 158 }: { y?: number }) {
  return (
    <g fill={C.black} stroke={C.black} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="64" y1={y} x2="136" y2={y} />
      <polygon points={`56,${y} 70,${y - 8} 70,${y + 8}`} stroke="none" />
      <polygon points={`144,${y} 130,${y - 8} 130,${y + 8}`} stroke="none" />
    </g>
  )
}

function BicycleIcon({ scale = 1, tx = 100, ty = 102 }: { scale?: number; tx?: number; ty?: number }) {
  return (
    <g transform={`translate(${tx},${ty}) scale(${scale}) translate(-100,-100)`}>
      <circle cx="72" cy="116" r="14" fill="none" stroke={C.black} strokeWidth="5.5" />
      <circle cx="128" cy="116" r="14" fill="none" stroke={C.black} strokeWidth="5.5" />
      <path
        d="M72 116 L94 92 L118 92 L128 116 M94 92 L100 116 L72 116 M90 82 L102 82 M114 82 L126 82 L118 92"
        fill="none"
        stroke={C.black}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

function WalkingPerson({ x = 100, y = 100, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`} fill={C.black}>
      <circle cx="0" cy="-26" r="7.5" />
      <path
        d="M-2 -15 L4 -15 L7 2 L16 25 L9 27 L1 7 L-7 27 L-14 25 L-5 1 L-12 7 L-16 3 L-6 -12 Z"
      />
      <path d="M4 -12 L15 -2 L11 3 L2 -6 Z" />
    </g>
  )
}

function renderSignGraphic(signId: string, uid: string): React.ReactNode {
  switch (signId) {
    // =========================================================================
    // UNIQUE & PRIORITY SHAPES
    // =========================================================================
    case 'stop':
      return (
        <g>
          <polygon
            points="65,16 135,16 184,65 184,135 135,184 65,184 16,135 16,65"
            fill={C.red}
          />
          <polygon
            points="69,25 131,25 175,69 175,131 131,175 69,175 25,131 25,69"
            fill="none"
            stroke={C.white}
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <text
            x="100"
            y="115"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="44"
            letterSpacing="2"
            fill={C.white}
          >
            STOP
          </text>
        </g>
      )

    case 'yield':
      return (
        <g>
          <polygon
            points="16,28 184,28 100,178"
            fill={C.red}
            stroke={C.white}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polygon
            points="46,47 154,47 100,142"
            fill={C.white}
            strokeLinejoin="round"
          />
          <text
            x="100"
            y="74"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="17.5"
            letterSpacing="0.5"
            fill={C.red}
          >
            YIELD
          </text>
        </g>
      )

    case 'school-zone':
      return (
        <g>
          <polygon
            points="100,14 180,75 158,180 42,180 20,75"
            fill={C.school}
            strokeLinejoin="round"
          />
          <polygon
            points="100,24 170,78 150,170 50,170 30,78"
            fill="none"
            stroke={C.black}
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          {/* Two school children silhouettes */}
          <WalkingPerson x={80} y={116} scale={1.15} />
          <WalkingPerson x={122} y={124} scale={0.92} />
        </g>
      )

    case 'railway-crossing':
      return (
        <g>
          {/* Seamless outer red crossbuck bars */}
          <g transform="rotate(45 100 100)">
            <rect x="80" y="12" width="40" height="176" rx="4" fill={C.red} />
          </g>
          <g transform="rotate(-45 100 100)">
            <rect x="80" y="12" width="40" height="176" rx="4" fill={C.red} />
          </g>
          {/* Seamless inner white crossbuck bars */}
          <g transform="rotate(45 100 100)">
            <rect x="87" y="19" width="26" height="162" rx="2" fill={C.white} />
          </g>
          <g transform="rotate(-45 100 100)">
            <rect x="87" y="19" width="26" height="162" rx="2" fill={C.white} />
          </g>
        </g>
      )

    case 'slow-moving-vehicle':
      return (
        <g>
          <polygon
            points="92,26 108,26 178,150 170,166 30,166 22,150"
            fill={C.red}
            strokeLinejoin="round"
          />
          <polygon
            points="100,52 152,146 48,146"
            fill={C.orange}
            strokeLinejoin="round"
          />
        </g>
      )

    case 'long-commercial-vehicle':
      return (
        <g>
          <rect
            x="12"
            y="52"
            width="176"
            height="96"
            rx="10"
            fill={C.yellow}
          />
          <rect
            x="21"
            y="61"
            width="158"
            height="78"
            rx="5"
            fill="none"
            stroke={C.black}
            strokeWidth="5"
          />
          {/* Long double-trailer silhouette */}
          <rect x="31" y="77" width="44" height="22" rx="2" fill={C.black} />
          <rect x="81" y="77" width="44" height="22" rx="2" fill={C.black} />
          <path d="M130 81 H155 L165 91 V99 H130 Z" fill={C.black} />
          <line x1="74" y1="94" x2="82" y2="94" stroke={C.black} strokeWidth="4" />
          <line x1="124" y1="94" x2="132" y2="94" stroke={C.black} strokeWidth="4" />
          <circle cx="42" cy="103" r="5" fill={C.black} />
          <circle cx="65" cy="103" r="5" fill={C.black} />
          <circle cx="92" cy="103" r="5" fill={C.black} />
          <circle cx="115" cy="103" r="5" fill={C.black} />
          <circle cx="154" cy="103" r="5" fill={C.black} />
          <text
            x="100"
            y="128"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="13.5"
            letterSpacing="1.2"
            fill={C.black}
          >
            LONG VEHICLE
          </text>
        </g>
      )

    // =========================================================================
    // REGULATORY SIGNS
    // =========================================================================
    case 'max-speed-80':
      return (
        <TallRegFrame>
          <text
            x="100"
            y="58"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="18"
            fill={C.black}
          >
            MAXIMUM
          </text>
          <text
            x="100"
            y="126"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="68"
            letterSpacing="-2"
            fill={C.black}
          >
            80
          </text>
          <text
            x="100"
            y="156"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="700"
            fontSize="16"
            fill={C.black}
          >
            km/h
          </text>
        </TallRegFrame>
      )

    case 'speed-limit-ahead-60':
      return (
        <TallRegFrame>
          <polygon points="100,32 124,60 109,60 109,74 91,74 91,60 76,60" fill={C.black} />
          <text
            x="100"
            y="138"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="64"
            letterSpacing="-2"
            fill={C.black}
          >
            60
          </text>
          <text
            x="100"
            y="163"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="700"
            fontSize="15"
            fill={C.black}
          >
            AHEAD
          </text>
        </TallRegFrame>
      )

    case 'do-not-enter':
      return (
        <SquareRegFrame>
          <circle cx="100" cy="100" r="56" fill={C.red} />
          <rect x="58" y="88" width="84" height="24" rx="3" fill={C.white} />
        </SquareRegFrame>
      )

    case 'one-way':
      return (
        <g>
          <rect x="14" y="54" width="172" height="92" rx="10" fill={C.black} stroke={C.white} strokeWidth="2.5" />
          <rect x="22" y="62" width="156" height="76" rx="6" fill="none" stroke={C.white} strokeWidth="4" />
          <polygon points="38,88 122,88 122,74 162,100 122,126 122,112 38,112" fill={C.white} />
          <text
            x="94"
            y="105"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="15"
            fill={C.black}
          >
            ONE WAY
          </text>
        </g>
      )

    case 'no-left-turn':
      return (
        <SquareRegFrame>
          <path
            d="M116 140 V96 Q116 82 102 82 H74"
            fill="none"
            stroke={C.black}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="58,82 82,66 82,98" fill={C.black} />
          <ProhibitionOverlay />
        </SquareRegFrame>
      )

    case 'no-right-turn':
      return (
        <SquareRegFrame>
          <path
            d="M84 140 V96 Q84 82 98 82 H126"
            fill="none"
            stroke={C.black}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="142,82 118,66 118,98" fill={C.black} />
          <ProhibitionOverlay />
        </SquareRegFrame>
      )

    case 'no-u-turn':
      return (
        <SquareRegFrame>
          <path
            d="M122 138 V86 A22 22 0 0 0 78 86 V112"
            fill="none"
            stroke={C.black}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="78,134 62,108 94,108" fill={C.black} />
          <ProhibitionOverlay />
        </SquareRegFrame>
      )

    case 'no-right-on-red':
      return (
        <TallRegFrame>
          {/* Compact vertical Ontario traffic signal centered at top */}
          <rect x="89" y="27" width="22" height="42" rx="4" fill={C.black} />
          <circle cx="100" cy="36" r="5" fill={C.red} />
          <circle cx="100" cy="48" r="4.3" fill="#4B5563" />
          <circle cx="100" cy="60" r="4.3" fill="#4B5563" />
          {/* Right turn prohibited symbol centered below signal */}
          <path
            d="M90 132 V109 Q90 101 98 101 H110"
            fill="none"
            stroke={C.black}
            strokeWidth="8.5"
            strokeLinecap="round"
          />
          <polygon points="122,101 107,91 107,111" fill={C.black} />
          <ProhibitionOverlay cx={100} cy={114} r={34} strokeWidth={9} />
          <text
            x="100"
            y="170"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="14"
            fill={C.black}
          >
            ON RED
          </text>
        </TallRegFrame>
      )

    case 'no-passing':
      return (
        <SquareRegFrame>
          {/* Left overtaking car */}
          <g transform="translate(64, 72)">
            <rect x="0" y="16" width="28" height="22" rx="4" fill={C.black} />
            <path d="M4 16 L8 6 H20 L24 16 Z" fill={C.black} />
            <rect x="4" y="37" width="6" height="6" rx="1" fill={C.black} />
            <rect x="18" y="37" width="6" height="6" rx="1" fill={C.black} />
          </g>
          {/* Right car */}
          <g transform="translate(108, 72)">
            <rect x="0" y="16" width="28" height="22" rx="4" fill={C.black} />
            <path d="M4 16 L8 6 H20 L24 16 Z" fill={C.black} />
            <rect x="4" y="37" width="6" height="6" rx="1" fill={C.black} />
            <rect x="18" y="37" width="6" height="6" rx="1" fill={C.black} />
          </g>
          {/* Dashed dividing center */}
          <line x1="100" y1="68" x2="100" y2="128" stroke={C.black} strokeWidth="3.5" strokeDasharray="8 6" />
          <ProhibitionOverlay />
        </SquareRegFrame>
      )

    case 'no-stopping':
      return (
        <TallRegFrame>
          {/* Black octagon inside red prohibition ring */}
          <polygon
            points="89,62 111,62 126,77 126,99 111,114 89,114 74,99 74,77"
            fill={C.black}
          />
          <ProhibitionOverlay cx={100} cy={88} r={44} />
          <CurbDoubleArrow y={156} />
        </TallRegFrame>
      )

    case 'no-standing':
      return (
        <TallRegFrame borderColor={C.red}>
          <text
            x="100"
            y="72"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="30"
            fill={C.red}
          >
            NO
          </text>
          <text
            x="100"
            y="107"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="18"
            fill={C.red}
          >
            STANDING
          </text>
          <line x1="56" y1="126" x2="144" y2="126" stroke={C.red} strokeWidth="3.5" />
          <CurbDoubleArrow y={156} />
        </TallRegFrame>
      )

    case 'no-parking':
      return (
        <TallRegFrame>
          <text
            x="100"
            y="108"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="60"
            fill={C.black}
          >
            P
          </text>
          <ProhibitionOverlay cx={100} cy={88} r={44} />
          <CurbDoubleArrow y={156} />
        </TallRegFrame>
      )

    case 'permissive-parking':
      return (
        <TallRegFrame>
          <text
            x="100"
            y="108"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="60"
            fill={C.black}
          >
            P
          </text>
          <PermissiveOverlay cx={100} cy={88} r={44} />
          <CurbDoubleArrow y={156} />
        </TallRegFrame>
      )

    case 'bicycle-route':
      return (
        <SquareRegFrame>
          <BicycleIcon scale={0.9} tx={100} ty={98} />
          <PermissiveOverlay />
        </SquareRegFrame>
      )

    case 'no-bicycles':
      return (
        <SquareRegFrame>
          <BicycleIcon scale={0.9} tx={100} ty={98} />
          <ProhibitionOverlay />
        </SquareRegFrame>
      )

    case 'no-pedestrians':
      return (
        <SquareRegFrame>
          <WalkingPerson x={100} y={102} scale={1.15} />
          <ProhibitionOverlay />
        </SquareRegFrame>
      )

    case 'keep-right':
      return (
        <TallRegFrame>
          {/* Traffic island nose on bottom left */}
          <path d="M56 164 V110 Q56 96 70 96 Q84 96 84 110 V164 Z" fill={C.black} />
          <rect x="64" y="106" width="12" height="12" rx="6" fill={C.white} />
          {/* Arrow curving right around island */}
          <path
            d="M114 156 V112 Q114 82 132 70 V52"
            fill="none"
            stroke={C.black}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <polygon points="132,34 116,60 148,60" fill={C.black} />
        </TallRegFrame>
      )

    case 'two-way-left-turn':
      return (
        <TallRegFrame>
          <rect x="46" y="28" width="108" height="144" rx="5" fill={C.black} />
          {/* Top-down arrow (opposing traffic turning to their left = viewer's right) */}
          <path
            d="M82 44 V66 Q82 78 96 78 H116"
            fill="none"
            stroke={C.white}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <polygon points="132,78 110,65 110,91" fill={C.white} />
          {/* Bottom-up arrow (our direction turning left) */}
          <path
            d="M118 156 V134 Q118 122 104 122 H84"
            fill="none"
            stroke={C.white}
            strokeWidth="9"
            strokeLinecap="round"
          />
          <polygon points="68,122 90,109 90,135" fill={C.white} />
          {/* Vertical dashed yellow lane divider lines */}
          <line x1="58" y1="36" x2="58" y2="164" stroke={C.yellow} strokeWidth="3.5" strokeDasharray="10 6" />
          <line x1="142" y1="36" x2="142" y2="164" stroke={C.yellow} strokeWidth="3.5" strokeDasharray="10 6" />
        </TallRegFrame>
      )

    case 'pedestrian-crossover':
      return (
        <TallRegFrame>
          {/* Large Ontario Pedestrian Crossover X */}
          <line x1="68" y1="36" x2="132" y2="94" stroke={C.black} strokeWidth="14" strokeLinecap="round" />
          <line x1="132" y1="36" x2="68" y2="94" stroke={C.black} strokeWidth="14" strokeLinecap="round" />
          {/* Walking pedestrian underneath */}
          <WalkingPerson x={100} y={138} scale={0.92} />
        </TallRegFrame>
      )

    case 'hov-lane':
      return (
        <TallRegFrame>
          {/* Top black diamond band */}
          <rect x="46" y="26" width="108" height="54" rx="4" fill={C.black} />
          <polygon points="100,34 123,53 100,72 77,53" fill="none" stroke={C.white} strokeWidth="5.5" />
          {/* Car silhouette with 2+ */}
          <rect x="66" y="106" width="68" height="24" rx="5" fill={C.black} />
          <path d="M74 106 L82 92 H118 L126 106 Z" fill={C.black} />
          <text
            x="100"
            y="124"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="17"
            fill={C.white}
          >
            2+
          </text>
          <text
            x="100"
            y="162"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="16"
            fill={C.black}
          >
            HOV ONLY
          </text>
        </TallRegFrame>
      )

    case 'community-safety-zone':
      return (
        <TallRegFrame>
          <rect x="46" y="26" width="108" height="44" rx="4" fill={C.black} />
          <text
            x="100"
            y="45"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="13"
            fill={C.white}
          >
            COMMUNITY
          </text>
          <text
            x="100"
            y="61"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="13"
            fill={C.white}
          >
            SAFETY ZONE
          </text>
          <text
            x="100"
            y="108"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="19"
            fill={C.red}
          >
            FINES
          </text>
          <text
            x="100"
            y="132"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="17"
            fill={C.red}
          >
            INCREASED
          </text>
          <line x1="60" y1="148" x2="140" y2="148" stroke={C.black} strokeWidth="3.5" />
          <text
            x="100"
            y="166"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="700"
            fontSize="12"
            fill={C.black}
          >
            BEGINS
          </text>
        </TallRegFrame>
      )

    case 'yield-to-bus':
      return (
        <SquareRegFrame>
          {/* Bus icon left */}
          <rect x="44" y="64" width="52" height="58" rx="6" fill={C.black} />
          <rect x="50" y="72" width="40" height="22" rx="2" fill={C.white} />
          <circle cx="55" cy="110" r="4" fill={C.yellow} />
          <circle cx="85" cy="110" r="4" fill={C.yellow} />
          <rect x="50" y="122" width="10" height="8" rx="2" fill={C.black} />
          <rect x="80" y="122" width="10" height="8" rx="2" fill={C.black} />
          {/* Yield triangle right */}
          <polygon points="104,70 156,70 130,118" fill={C.red} strokeLinejoin="round" />
          <polygon points="116,78 144,78 130,104" fill={C.white} strokeLinejoin="round" />
          <text
            x="100"
            y="152"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="14"
            fill={C.black}
          >
            YIELD TO BUS
          </text>
        </SquareRegFrame>
      )

    case 'school-bus-both-directions':
      return (
        <TallRegFrame>
          {/* Red STOP regulatory header */}
          <rect x="46" y="26" width="108" height="27" rx="4" fill={C.red} />
          <text
            x="100"
            y="46"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="18"
            letterSpacing="1.5"
            fill={C.white}
          >
            STOP
          </text>
          {/* School bus silhouette with upper flashing red signals */}
          <circle cx="84" cy="64" r="4.2" fill={C.red} />
          <circle cx="116" cy="64" r="4.2" fill={C.red} />
          <line x1="72" y1="60" x2="77" y2="63" stroke={C.red} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="128" y1="60" x2="123" y2="63" stroke={C.red} strokeWidth="2.8" strokeLinecap="round" />
          <rect x="76" y="70" width="48" height="32" rx="5" fill={C.black} />
          <rect x="82" y="76" width="36" height="12" rx="2" fill={C.white} />
          <circle cx="85" cy="95" r="3" fill={C.yellow} />
          <circle cx="115" cy="95" r="3" fill={C.yellow} />
          <rect x="81" y="102" width="9" height="6" rx="1.5" fill={C.black} />
          <rect x="110" y="102" width="9" height="6" rx="1.5" fill={C.black} />
          {/* Regulatory wording */}
          <text
            x="100"
            y="122"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="10.8"
            fill={C.black}
          >
            FOR SCHOOL BUS
          </text>
          <text
            x="100"
            y="135"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="700"
            fontSize="9.8"
            fill={C.black}
          >
            WHEN FLASHING
          </text>
          {/* OTM Rb-37t BOTH DIRECTIONS tab */}
          <rect x="46" y="145" width="108" height="28" rx="4" fill={C.black} />
          <text
            x="100"
            y="163"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="10.2"
            letterSpacing="0.4"
            fill={C.white}
          >
            BOTH DIRECTIONS
          </text>
        </TallRegFrame>
      )

    // =========================================================================
    // WARNING SIGNS
    // =========================================================================
    case 'curve-ahead':
      return (
        <DiamondFrame fill={C.yellow}>
          <path
            d="M88 142 V104 Q88 78 118 68"
            fill="none"
            stroke={C.black}
            strokeWidth="13"
            strokeLinecap="round"
          />
          <polygon points="134,64 106,54 113,82" fill={C.black} />
        </DiamondFrame>
      )

    case 'sharp-turn-ahead':
      return (
        <DiamondFrame fill={C.yellow}>
          <path
            d="M82 142 V84 H122"
            fill="none"
            stroke={C.black}
            strokeWidth="13"
            strokeLinecap="round"
            strokeLinejoin="miter"
          />
          <polygon points="140,84 114,68 114,100" fill={C.black} />
        </DiamondFrame>
      )

    case 'winding-road':
      return (
        <DiamondFrame fill={C.yellow}>
          <path
            d="M92 148 V130 L114 110 L84 86 L108 66"
            fill="none"
            stroke={C.black}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon points="122,54 94,58 112,79" fill={C.black} />
        </DiamondFrame>
      )

    case 'advisory-speed-40':
      return (
        <g>
          {/* Upper warning diamond scaled cleanly above advisory speed tab */}
          <g transform="translate(100,68) scale(0.68) translate(-100,-100)">
            <DiamondFrame fill={C.yellow}>
              <path
                d="M88 142 V104 Q88 78 118 68"
                fill="none"
                stroke={C.black}
                strokeWidth="14"
                strokeLinecap="round"
              />
              <polygon points="136,64 106,54 114,83" fill={C.black} />
            </DiamondFrame>
          </g>
          {/* Yellow advisory speed tab underneath with crisp separation */}
          <rect x="64" y="136" width="72" height="52" rx="7" fill={C.yellow} />
          <rect x="69" y="141" width="62" height="42" rx="4" fill="none" stroke={C.black} strokeWidth="3.5" />
          <text
            x="100"
            y="166"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="24"
            fill={C.black}
          >
            40
          </text>
          <text
            x="100"
            y="179"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="700"
            fontSize="10.5"
            fill={C.black}
          >
            km/h
          </text>
        </g>
      )

    case 'chevron-alignment':
      return (
        <g>
          <rect x="32" y="16" width="136" height="168" rx="11" fill={C.yellow} />
          <rect x="41" y="25" width="118" height="150" rx="6" fill="none" stroke={C.black} strokeWidth="5" />
          <polygon points="64,34 100,34 140,100 100,166 64,166 104,100" fill={C.black} />
        </g>
      )

    case 'narrow-bridge':
      return (
        <DiamondFrame fill={C.yellow}>
          <path d="M74 144 V118 L86 96 V58" fill="none" stroke={C.black} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M126 144 V118 L114 96 V58" fill="none" stroke={C.black} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </DiamondFrame>
      )

    case 'right-lane-ends':
      return (
        <DiamondFrame fill={C.yellow}>
          <line x1="78" y1="56" x2="78" y2="146" stroke={C.black} strokeWidth="10" strokeLinecap="round" />
          <line x1="100" y1="88" x2="100" y2="146" stroke={C.black} strokeWidth="4" strokeDasharray="10 8" />
          <path d="M124 146 V114 L106 86 V56" fill="none" stroke={C.black} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </DiamondFrame>
      )

    case 'merging-traffic':
      return (
        <DiamondFrame fill={C.yellow}>
          <line x1="86" y1="146" x2="86" y2="70" stroke={C.black} strokeWidth="11" strokeLinecap="round" />
          <polygon points="86,48 70,74 102,74" fill={C.black} />
          <path d="M130 132 L92 92" fill="none" stroke={C.black} strokeWidth="11" strokeLinecap="round" />
        </DiamondFrame>
      )

    case 'divided-highway-begins':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Median nose at TOP */}
          <path d="M88 52 H112 V82 Q112 94 100 94 Q88 94 88 82 Z" fill={C.black} />
          {/* Left downward arrow */}
          <line x1="74" y1="78" x2="74" y2="132" stroke={C.black} strokeWidth="8" strokeLinecap="round" />
          <polygon points="74,146 62,126 86,126" fill={C.black} />
          {/* Right upward arrow */}
          <line x1="126" y1="138" x2="126" y2="86" stroke={C.black} strokeWidth="8" strokeLinecap="round" />
          <polygon points="126,70 114,90 138,90" fill={C.black} />
        </DiamondFrame>
      )

    case 'divided-highway-ends':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Median nose at BOTTOM */}
          <path d="M88 148 H112 V118 Q112 106 100 106 Q88 106 88 118 Z" fill={C.black} />
          {/* Left downward arrow */}
          <line x1="74" y1="64" x2="74" y2="118" stroke={C.black} strokeWidth="8" strokeLinecap="round" />
          <polygon points="74,132 62,112 86,112" fill={C.black} />
          {/* Right upward arrow */}
          <line x1="126" y1="124" x2="126" y2="72" stroke={C.black} strokeWidth="8" strokeLinecap="round" />
          <polygon points="126,56 114,76 138,76" fill={C.black} />
        </DiamondFrame>
      )

    case 'traffic-lights-ahead':
      return (
        <DiamondFrame fill={C.yellow}>
          <rect x="81" y="54" width="38" height="92" rx="7" fill={C.black} />
          <circle cx="100" cy="72" r="10.5" fill={C.red} />
          <circle cx="100" cy="100" r="10.5" fill={C.yellow} />
          <circle cx="100" cy="128" r="10.5" fill="#22C55E" />
        </DiamondFrame>
      )

    case 'stop-ahead':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Upward arrow above mini red octagon */}
          <polygon points="100,44 82,68 93,68 93,82 107,82 107,68 118,68" fill={C.black} />
          <polygon
            points="86,92 114,92 132,110 132,138 114,156 86,156 68,138 68,110"
            fill={C.red}
            stroke={C.white}
            strokeWidth="2.5"
          />
        </DiamondFrame>
      )

    case 'roundabout-ahead':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Three symmetric counter-clockwise curved arrows at 120° intervals */}
          {[0, 120, 240].map((angle) => (
            <g key={angle} transform={`rotate(${angle} 100 100)`}>
              <path
                d="M130.9 91.7 A32 32 0 0 0 102 68.1"
                fill="none"
                stroke={C.black}
                strokeWidth="9"
                strokeLinecap="round"
              />
              <polygon points="88,68 106,57 106,79" fill={C.black} />
            </g>
          ))}
        </DiamondFrame>
      )

    case 'slippery-when-wet':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Car silhouette */}
          <rect x="74" y="68" width="52" height="22" rx="4" fill={C.black} />
          <path d="M81 68 L87 55 H113 L119 68 Z" fill={C.black} />
          <rect x="79" y="88" width="9" height="8" rx="1.5" fill={C.black} />
          <rect x="112" y="88" width="9" height="8" rx="1.5" fill={C.black} />
          {/* Wavy skid tracks */}
          <path d="M84 98 C66 112, 102 122, 80 144" fill="none" stroke={C.black} strokeWidth="6.5" strokeLinecap="round" />
          <path d="M116 98 C98 112, 134 122, 112 144" fill="none" stroke={C.black} strokeWidth="6.5" strokeLinecap="round" />
        </DiamondFrame>
      )

    case 'steep-hill':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Sloped wedge cleanly inside diamond safe zone */}
          <polygon points="64,104 134,132 64,132" fill={C.black} />
          {/* Truck tilted smoothly down 21.8° grade */}
          <g transform="translate(101,95) rotate(21.8) scale(0.92)">
            <rect x="-28" y="-14" width="34" height="18" rx="2" fill={C.black} />
            <path d="M9 -10 H20 L25 -3 V4 H9 Z" fill={C.black} />
            <circle cx="-18" cy="7" r="4.5" fill={C.black} />
            <circle cx="0" cy="7" r="4.5" fill={C.black} />
            <circle cx="17" cy="7" r="4.5" fill={C.black} />
          </g>
        </DiamondFrame>
      )

    case 'deer-crossing':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Clean geometric leaping deer silhouette */}
          <g transform="translate(-3, 2)" fill={C.black}>
            <path d="M62 124 L76 102 L114 94 L124 72 L134 70 L132 79 L123 82 L120 100 L136 122 L128 126 L114 108 L92 110 L76 136 L68 133 L82 112 L68 128 Z" />
            {/* Antlers */}
            <path d="M124 72 L116 58 M120 65 L127 60 M127 71 L130 57" stroke={C.black} strokeWidth="3.5" strokeLinecap="round" />
            {/* Tail */}
            <polygon points="76,102 66,95 72,107" />
          </g>
        </DiamondFrame>
      )

    case 'hidden-school-bus-stop':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* School bus front silhouette */}
          <rect x="74" y="76" width="52" height="46" rx="6" fill={C.black} />
          <rect x="81" y="85" width="38" height="16" rx="2" fill={C.yellow} />
          <circle cx="84" cy="111" r="4" fill={C.yellow} />
          <circle cx="116" cy="111" r="4" fill={C.yellow} />
          <rect x="80" y="122" width="10" height="8" rx="1.5" fill={C.black} />
          <rect x="110" y="122" width="10" height="8" rx="1.5" fill={C.black} />
          {/* Overhead flashing beacon rays */}
          <circle cx="84" cy="70" r="4.5" fill={C.red} />
          <circle cx="116" cy="70" r="4.5" fill={C.red} />
          <line x1="84" y1="54" x2="84" y2="61" stroke={C.black} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="116" y1="54" x2="116" y2="61" stroke={C.black} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="68" y1="62" x2="75" y2="66" stroke={C.black} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="132" y1="62" x2="125" y2="66" stroke={C.black} strokeWidth="3.5" strokeLinecap="round" />
        </DiamondFrame>
      )

    case 'railway-ahead':
      return (
        <DiamondFrame fill={C.yellow}>
          {/* Vertical highway */}
          <line x1="100" y1="54" x2="100" y2="146" stroke={C.black} strokeWidth="14" />
          {/* Angled railway line */}
          <line x1="58" y1="120" x2="142" y2="80" stroke={C.black} strokeWidth="6" strokeLinecap="round" />
          {/* Cross ties */}
          <line x1="70" y1="106" x2="77" y2="121" stroke={C.black} strokeWidth="4.5" />
          <line x1="85" y1="99" x2="92" y2="114" stroke={C.black} strokeWidth="4.5" />
          <line x1="112" y1="86" x2="119" y2="101" stroke={C.black} strokeWidth="4.5" />
          <line x1="127" y1="79" x2="134" y2="94" stroke={C.black} strokeWidth="4.5" />
        </DiamondFrame>
      )

    case 'low-clearance':
      return (
        <DiamondFrame fill={C.yellow}>
          <polygon points="100,48 86,66 114,66" fill={C.black} transform="rotate(180 100 57)" />
          <text
            x="100"
            y="112"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="31"
            fill={C.black}
          >
            4.2 m
          </text>
          <polygon points="100,134 86,152 114,152" fill={C.black} />
        </DiamondFrame>
      )

    case 'hazard-marker': {
      const clipId = `hazard-clip-${uid}`
      return (
        <g>
          <defs>
            <clipPath id={clipId}>
              <rect x="64" y="18" width="72" height="164" rx="8" />
            </clipPath>
          </defs>
          <rect x="64" y="18" width="72" height="164" rx="8" fill={C.yellow} stroke={C.black} strokeWidth="4" />
          {/* Stripes sloping downward to the RIGHT (pass on right) */}
          <g clipPath={`url(#${clipId})`} stroke={C.black} strokeWidth="20">
            <line x1="44" y1="10" x2="156" y2="74" />
            <line x1="44" y1="54" x2="156" y2="118" />
            <line x1="44" y1="98" x2="156" y2="162" />
            <line x1="44" y1="142" x2="156" y2="206" />
          </g>
          <rect x="64" y="18" width="72" height="164" rx="8" fill="none" stroke={C.black} strokeWidth="4.5" />
        </g>
      )
    }

    case 'checkerboard-turn': {
      const clipId = `checker-clip-${uid}`
      return (
        <g>
          <defs>
            <clipPath id={clipId}>
              <rect x="27" y="27" width="146" height="146" rx="7" />
            </clipPath>
          </defs>
          <rect x="22" y="22" width="156" height="156" rx="11" fill={C.yellow} />
          {/* 4x4 checkerboard pattern clipped neatly inside rounded border */}
          <g clipPath={`url(#${clipId})`}>
            {[0, 1, 2, 3].map((row) =>
              [0, 1, 2, 3].map((col) =>
                (row + col) % 2 === 0 ? (
                  <rect
                    key={`${row}-${col}`}
                    x={27 + col * 36.5}
                    y={27 + row * 36.5}
                    width="36.5"
                    height="36.5"
                    fill={C.black}
                  />
                ) : null,
              ),
            )}
          </g>
          <rect x="27" y="27" width="146" height="146" rx="7" fill="none" stroke={C.black} strokeWidth="5" />
          {/* Inner warning plaque with sharp arrow */}
          <rect x="52" y="52" width="96" height="96" rx="8" fill={C.yellow} stroke={C.black} strokeWidth="4.5" />
          <path d="M84 128 V86 H118" fill="none" stroke={C.black} strokeWidth="12" strokeLinecap="round" />
          <polygon points="134,86 112,72 112,100" fill={C.black} />
        </g>
      )
    }

    case 'bump-ahead':
      return (
        <DiamondFrame fill={C.yellow}>
          <path
            d="M60 120 H78 Q100 74 122 120 H140"
            fill={C.black}
            stroke={C.black}
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="60" y="118" width="80" height="10" rx="2" fill={C.black} />
        </DiamondFrame>
      )

    // =========================================================================
    // TEMPORARY CONDITIONS / CONSTRUCTION
    // =========================================================================
    case 'road-work-ahead':
      return (
        <DiamondFrame fill={C.orange}>
          <g transform="translate(6, -3)">
            {/* Worker shovelling pile */}
            <circle cx="105" cy="70" r="8" fill={C.black} />
            <path
              d="M100 81 L110 83 L112 106 L124 134 L115 136 L104 112 L94 136 L86 134 L96 105 L88 94 L97 82 Z"
              fill={C.black}
            />
            {/* Shovel */}
            <line x1="94" y1="90" x2="72" y2="128" stroke={C.black} strokeWidth="5.5" strokeLinecap="round" />
            {/* Dirt pile */}
            <path d="M58 135 Q73 112 90 135 Z" fill={C.black} />
          </g>
        </DiamondFrame>
      )

    case 'construction-1km':
      return (
        <g>
          <rect x="14" y="44" width="172" height="112" rx="11" fill={C.orange} />
          <rect x="23" y="53" width="154" height="94" rx="6" fill="none" stroke={C.black} strokeWidth="5" />
          <text
            x="100"
            y="88"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="22"
            fill={C.black}
          >
            ROAD WORK
          </text>
          <text
            x="100"
            y="128"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="34"
            fill={C.black}
          >
            1 km
          </text>
        </g>
      )

    case 'flagger-ahead':
      return (
        <DiamondFrame fill={C.orange}>
          <g transform="translate(-6, 0)">
            {/* Person */}
            <circle cx="94" cy="68" r="8" fill={C.black} />
            <path d="M84 80 H104 L106 110 L110 138 H100 L94 114 L88 138 H78 L82 110 Z" fill={C.black} />
            {/* Arm holding paddle */}
            <line x1="102" y1="88" x2="125" y2="88" stroke={C.black} strokeWidth="7" strokeLinecap="round" />
            <line x1="125" y1="70" x2="125" y2="136" stroke={C.black} strokeWidth="4.5" strokeLinecap="round" />
            <polygon
              points="119,58 131,58 138,65 138,77 131,84 119,84 112,77 112,65"
              fill={C.black}
            />
          </g>
        </DiamondFrame>
      )

    case 'survey-crew':
      return (
        <DiamondFrame fill={C.orange}>
          {/* Person looking into tripod */}
          <circle cx="80" cy="74" r="7.5" fill={C.black} />
          <path d="M74 84 L86 84 L88 110 L92 134 H84 L80 112 L74 134 H66 L72 108 Z" fill={C.black} />
          {/* Tripod */}
          <rect x="108" y="80" width="22" height="10" rx="2" fill={C.black} />
          <line x1="119" y1="90" x2="105" y2="134" stroke={C.black} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="119" y1="90" x2="119" y2="134" stroke={C.black} strokeWidth="4.5" strokeLinecap="round" />
          <line x1="119" y1="90" x2="133" y2="134" stroke={C.black} strokeWidth="4.5" strokeLinecap="round" />
        </DiamondFrame>
      )

    case 'detour-ahead':
      return (
        <g>
          <rect x="12" y="52" width="176" height="96" rx="11" fill={C.orange} />
          <rect x="21" y="61" width="158" height="78" rx="6" fill="none" stroke={C.black} strokeWidth="5" />
          <polygon points="34,82 126,82 126,68 168,100 126,132 126,118 34,118" fill={C.black} />
          <text
            x="88"
            y="107"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="20"
            letterSpacing="1"
            fill={C.orange}
          >
            DETOUR
          </text>
        </g>
      )

    case 'lane-closed-ahead':
      return (
        <DiamondFrame fill={C.orange}>
          <line x1="78" y1="56" x2="78" y2="146" stroke={C.black} strokeWidth="10" strokeLinecap="round" />
          <line x1="100" y1="88" x2="100" y2="146" stroke={C.black} strokeWidth="4" strokeDasharray="10 8" />
          <path d="M124 146 V114 L106 86 V56" fill="none" stroke={C.black} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
        </DiamondFrame>
      )

    case 'grooved-pavement':
      return (
        <DiamondFrame fill={C.orange}>
          {/* Grooved vertical lines following diamond safe taper */}
          {[
            { x: 74, endY: 132 },
            { x: 87, endY: 140 },
            { x: 100, endY: 144 },
            { x: 113, endY: 140 },
            { x: 126, endY: 132 },
          ].map(({ x, endY }) => (
            <path
              key={x}
              d={`M${x} 95 Q${x - 3.5} 109 ${x} 120 Q${x + 3.5} ${Math.round((120 + endY) / 2)} ${x} ${endY}`}
              fill="none"
              stroke={C.black}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          ))}
          {/* Car above grooved surface */}
          <rect x="74" y="64" width="52" height="20" rx="4" fill={C.black} />
          <path d="M81 64 L87 52 H113 L119 64 Z" fill={C.black} />
          <rect x="79" y="83" width="9" height="7" rx="1.5" fill={C.black} />
          <rect x="112" y="83" width="9" height="7" rx="1.5" fill={C.black} />
        </DiamondFrame>
      )

    case 'construction-fines-doubled':
      return (
        <TallRegFrame>
          <rect x="46" y="26" width="108" height="52" rx="4" fill={C.orange} />
          <text
            x="100"
            y="48"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="12.5"
            fill={C.black}
          >
            CONSTRUCTION
          </text>
          <text
            x="100"
            y="66"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="14.5"
            fill={C.black}
          >
            ZONE
          </text>
          <text
            x="100"
            y="108"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="15.5"
            fill={C.black}
          >
            SPEED FINES
          </text>
          <text
            x="100"
            y="134"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="19.5"
            fill={C.red}
          >
            DOUBLED
          </text>
          <text
            x="100"
            y="158"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="700"
            fontSize="10"
            fill={C.black}
          >
            WORKERS PRESENT
          </text>
        </TallRegFrame>
      )

    // =========================================================================
    // INFORMATION & DIRECTION
    // =========================================================================
    case 'freeway-exit':
      return (
        <g>
          {/* Exit number tab top right */}
          <rect x="102" y="30" width="82" height="34" rx="7" fill={C.guideGreen} />
          <rect x="107" y="35" width="72" height="24" rx="4" fill="none" stroke={C.white} strokeWidth="2.8" />
          <text
            x="143"
            y="52"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="14.5"
            fill={C.white}
          >
            EXIT 204
          </text>
          {/* Main guide sign */}
          <rect x="16" y="64" width="168" height="98" rx="11" fill={C.guideGreen} />
          <rect x="23" y="71" width="154" height="84" rx="6" fill="none" stroke={C.white} strokeWidth="3.5" />
          {/* Official Ontario King's Highway 401 crown shield */}
          <g transform="translate(33, 86)">
            <path
              d="M6 10 L10 3 L19 7 L28 3 L32 10 Z"
              fill={C.white}
            />
            <rect x="2" y="11" width="34" height="34" rx="5" fill={C.white} />
            <text
              x="19"
              y="34"
              textAnchor="middle"
              fontFamily="Space Grotesk Variable, system-ui, sans-serif"
              fontWeight="800"
              fontSize="15.5"
              letterSpacing="-0.5"
              fill={C.black}
            >
              401
            </text>
          </g>
          <text
            x="78"
            y="106"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="14.5"
            fill={C.white}
          >
            HWY 401
          </text>
          <text
            x="78"
            y="128"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="700"
            fontSize="13.5"
            fill={C.white}
            fillOpacity="0.92"
          >
            EAST
          </text>
          {/* Diagonal upward-right exit arrow */}
          <line x1="141" y1="143" x2="160" y2="122" stroke={C.white} strokeWidth="7" strokeLinecap="round" />
          <polygon points="167,114 149,120 161,132" fill={C.white} />
        </g>
      )

    case 'hospital':
      return (
        <g>
          <rect x="22" y="22" width="156" height="156" rx="14" fill={C.blue} />
          <rect x="31" y="31" width="138" height="138" rx="9" fill="none" stroke={C.white} strokeWidth="5" />
          <text
            x="100"
            y="135"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="100"
            fill={C.white}
          >
            H
          </text>
        </g>
      )

    case 'wheelchair-accessible':
      return (
        <g>
          <rect x="22" y="22" width="156" height="156" rx="14" fill={C.blue} />
          <rect x="31" y="31" width="138" height="138" rx="9" fill="none" stroke={C.white} strokeWidth="5" />
          <circle cx="96" cy="60" r="10" fill={C.white} />
          <path
            d="M94 74 V108 H124 L134 134 L144 130"
            fill="none"
            stroke={C.white}
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="94" y1="88" x2="118" y2="88" stroke={C.white} strokeWidth="8" strokeLinecap="round" />
          <path
            d="M84 94 A26 26 0 1 0 118 128"
            fill="none"
            stroke={C.white}
            strokeWidth="9"
            strokeLinecap="round"
          />
        </g>
      )

    case 'emergency-detour-route':
      return (
        <g>
          <rect x="32" y="12" width="136" height="176" rx="13" fill={C.white} />
          <rect x="40" y="20" width="120" height="160" rx="8" fill="none" stroke={C.blue} strokeWidth="5.5" />
          <rect x="46" y="26" width="108" height="58" rx="4" fill={C.blue} />
          <text
            x="100"
            y="67"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="35"
            letterSpacing="2"
            fill={C.white}
          >
            EDR
          </text>
          <text
            x="100"
            y="105"
            textAnchor="middle"
            fontFamily="Space Grotesk Variable, system-ui, sans-serif"
            fontWeight="800"
            fontSize="10.2"
            letterSpacing="0.2"
            fill={C.blue}
          >
            EMERGENCY DETOUR
          </text>
          <polygon points="100,118 124,146 109,146 109,169 91,169 91,146 76,146" fill={C.blue} />
        </g>
      )

    default:
      return (
        <g>
          <rect x="24" y="24" width="152" height="152" rx="14" fill="#374151" stroke={C.white} strokeWidth="4" />
          <text x="100" y="110" textAnchor="middle" fontSize="22" fill={C.white}>
            ?
          </text>
        </g>
      )
  }
}

export const OntarioSignSvg: React.FC<OntarioSignSvgProps> = ({
  signId,
  className = 'w-36 h-36',
  ariaLabel,
}) => {
  const uid = useId().replace(/:/g, '')
  const meta = SIGN_BY_ID[signId]
  const label = ariaLabel ?? (meta ? `${meta.name} Ontario road sign` : 'Ontario road sign')

  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={label}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {renderSignGraphic(signId, uid)}
    </svg>
  )
}
