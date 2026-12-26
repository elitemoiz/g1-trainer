import type { TestableNumberItem } from '../types/trainer'

export interface NumberGroupMeta {
  id: TestableNumberItem['group']
  label: string
}

export const NUMBER_GROUPS: NumberGroupMeta[] = [
  { id: 'exam-thresholds', label: 'DriveTest Exam' },
  { id: 'g1-g2-rules', label: 'G1 / G2 Limits' },
  { id: 'distances-parking', label: 'Distances & Parking' },
  { id: 'speed-highways', label: 'Speed & 110 km/h' },
  { id: 'demerits-impaired', label: 'Demerits & Impaired' },
  { id: 'lights-collisions', label: 'Lights & $5,000 Crash' },
]

export const TESTABLE_NUMBERS: TestableNumberItem[] = [
  // DriveTest Exam
  {
    id: 'num-exam-split',
    group: 'exam-thresholds',
    value: '16 / 20',
    label: 'DriveTest G1 Pass Threshold (Each Section)',
    detail: 'Untimed 40-question test split into 20 Road Signs + 20 Rules of the Road. You must get at least 16/20 (80%) on BOTH sections independently.',
    examTrap: 'Scoring 20/20 on Signs and 15/20 on Rules is a FAIL on Rules (you only retake the failed section).',
  },
  {
    id: 'num-age',
    group: 'exam-thresholds',
    value: '16 yrs',
    label: 'Minimum Age for Ontario G1',
    detail: 'Must be at least 16 years old, pass the vision check, and pass both written sections.',
  },
  {
    id: 'num-address',
    group: 'exam-thresholds',
    value: '6 days / 60 days',
    label: 'Address Change vs New Ontario Resident',
    detail: 'Notify ServiceOntario within 6 days of changing address/name. New residents moving to Ontario have 60 days to obtain an Ontario licence.',
  },

  // G1 / G2 Limits
  {
    id: 'num-g1-bac',
    group: 'g1-g2-rules',
    value: '0.00% BAC',
    label: 'Zero Tolerance (All G1/G2 & Age 21 or Under)',
    detail: 'Strictly zero alcohol and zero cannabis/drugs in your system for all novice drivers and anyone aged 21 or under.',
  },
  {
    id: 'num-accompanying',
    group: 'g1-g2-rules',
    value: '4+ yrs / < 0.05%',
    label: 'G1 Accompanying Driver Requirements',
    detail: 'Must hold a full Class G licence (4 dots) with at least 4 years experience, BAC under 0.05% (0.00% if ≤21), and sit ONLY in the front passenger seat.',
  },
  {
    id: 'num-curfew',
    group: 'g1-g2-rules',
    value: '12 AM – 5 AM',
    label: 'G1 Nighttime Driving Ban',
    detail: 'G1 drivers cannot drive between midnight and 5:00 a.m. — even with a qualified accompanying driver.',
  },
  {
    id: 'num-bde',
    group: 'g1-g2-rules',
    value: '12 mo (8 mo BDE)',
    label: 'G1 to G2 Wait Time & 5-Year Window',
    detail: 'Wait 12 months before taking the G2 road test (reduced to 8 months with MTO-approved BDE), wait 12 more months for full G, and finish everything within 5 years.',
  },
  {
    id: 'num-g2-teen',
    group: 'g1-g2-rules',
    value: '1 → 3 teens',
    label: 'G2 Teen Late-Night Passenger Cap (12–5 AM)',
    detail: 'G2 drivers aged 19 or under: max 1 passenger ≤19 during first 6 months, then up to 3 passengers ≤19 after 6 months (exemptions: immediate family or qualified G front-seat supervisor).',
  },

  // Distances & Parking
  {
    id: 'num-school-bus',
    group: 'distances-parking',
    value: '20 m',
    label: 'Stopped School Bus (Flashing Red Lights)',
    detail: 'Stop at least 20 metres behind a school bus with flashing upper red lights. Oncoming traffic must also stop unless separated by a physical median.',
    examTrap: 'Painted yellow lines do NOT count as a physical median — oncoming traffic MUST stop!',
  },
  {
    id: 'num-streetcar',
    group: 'distances-parking',
    value: '2 m',
    label: 'Stopped Streetcar (No Safety Island)',
    detail: 'Stop at least 2 metres behind the rear doors of a stopped streetcar until passengers clear the road and doors close.',
  },
  {
    id: 'num-cyclist',
    group: 'distances-parking',
    value: '1 m',
    label: 'Passing Distance for Cyclists',
    detail: 'Leave at least 1 metre of lateral clearance when passing a bicycle (2 demerit points if violated).',
  },
  {
    id: 'num-hydrant',
    group: 'distances-parking',
    value: '3 m',
    label: 'No Parking Near a Fire Hydrant',
    detail: 'Never park within 3 metres of any fire hydrant.',
  },
  {
    id: 'num-rail-stop-park',
    group: 'distances-parking',
    value: '5 m / 15 m',
    label: 'Railway Crossing: Stop vs Park',
    detail: 'Stop at least 5 metres from the nearest rail for a train; never PARK within 15 metres of the nearest rail.',
    examTrap: '5 m = active stop for a train; 15 m = no parking near tracks.',
  },
  {
    id: 'num-intersection-park',
    group: 'distances-parking',
    value: '9 m / 15 m',
    label: 'No Parking Near Intersections',
    detail: 'Do not park within 9 metres of an intersection — or within 15 metres if controlled by traffic lights.',
  },
  {
    id: 'num-crossover-30m',
    group: 'distances-parking',
    value: '30 m',
    label: 'No Passing Near a Pedestrian Crossover',
    detail: 'Never pass or overtake another vehicle within 30 metres of a pedestrian crossover — the vehicle ahead may be stopping for a pedestrian you cannot see.',
    examTrap: 'You must also stop and wait until pedestrians have completely crossed the ENTIRE roadway (4 demerit points if violated).',
  },
  {
    id: 'num-hill-park-125m',
    group: 'distances-parking',
    value: '125 m',
    label: 'Parking Sightline on a Curve or Hill',
    detail: 'Never park on a curve, hill, or anywhere approaching drivers cannot clearly see your vehicle from at least 125 metres in both directions.',
    examTrap: 'Watch the number swap: 125 m clear view to PARK on a hill/curve vs 150 m clear view to make a U-TURN!',
  },
  {
    id: 'num-uturn',
    group: 'distances-parking',
    value: '150 m',
    label: 'U-Turn Clear Sightline Both Ways',
    detail: 'Never make a U-turn unless you have at least 150 metres of unobstructed view in both directions (and never within 30 m of railway tracks).',
  },
  {
    id: 'num-following',
    group: 'distances-parking',
    value: '2 seconds',
    label: 'Minimum Dry-Weather Following Distance',
    detail: 'Keep at least 2 full seconds behind the vehicle ahead in ideal conditions; expand to 3–4+ seconds in rain, snow, fog, or at night.',
  },

  // Speed & 110 km/h
  {
    id: 'num-default-speeds',
    group: 'speed-highways',
    value: '50 / 80 km/h',
    label: 'Default Unposted Speed Limits',
    detail: '50 km/h inside cities, towns, and villages; 80 km/h on rural roads outside municipalities (unless otherwise posted).',
  },
  {
    id: 'num-110-highways',
    group: 'speed-highways',
    value: '110 km/h',
    label: 'Permanent 110 km/h Freeway Network',
    detail: 'Approximately 89% of Ontario’s 400-series freeway network is permanently posted at 110 km/h (urban stretches like central Toronto 401 and urban QEW remain 100 km/h). G1 drivers remain banned from all 400-series highways without a certified instructor.',
  },
  {
    id: 'num-stunt',
    group: 'speed-highways',
    value: '40 / 50 / 150 km/h',
    label: 'Stunt Driving Speed Triggers',
    detail: '40+ km/h over where limit is <80 km/h; 50+ km/h over where limit is ≥80 km/h; OR 150 km/h or faster ANYWHERE in Ontario (only 40 over on a 110 km/h highway!).',
    examTrap: 'Immediate roadside penalty: 30-day licence suspension + 14-day vehicle impoundment + 6 demerits upon conviction.',
  },
  {
    id: 'num-slow-vehicle',
    group: 'speed-highways',
    value: '≤ 40 km/h',
    label: 'Slow-Moving Vehicle Triangle Threshold',
    detail: 'Fluorescent orange/red triangle marks farm tractors, road equipment, and buggies travelling 40 km/h or slower.',
  },
  {
    id: 'num-tread',
    group: 'speed-highways',
    value: '1.5 mm',
    label: 'Minimum Passenger Tire Tread Depth',
    detail: 'Replace passenger tires once tread depth wears below 1.5 mm or touches the built-in wear bars.',
  },

  // Demerits & Impaired
  {
    id: 'num-demerit-retention',
    group: 'demerits-impaired',
    value: '2 years',
    label: 'Demerit Point Retention Window',
    detail: 'Start at 0 points. Demerit points remain on your record for 2 years from the exact date of the offence (also transferred from other provinces, New York, and Michigan).',
  },
  {
    id: 'num-novice-demerits',
    group: 'demerits-impaired',
    value: '2 / 6 / 9 pts',
    label: 'Novice (G1/G2) Demerit Thresholds',
    detail: '2–5 pts = warning letter; 6–8 pts = 2nd warning letter / possible MTO interview; 9+ pts = 60-day suspension, then points reset to 4.',
    examTrap: 'After suspension, novice points drop to 4 (NOT 0).',
  },
  {
    id: 'num-full-demerits',
    group: 'demerits-impaired',
    value: '6 / 9 / 15 pts',
    label: 'Full Class G Demerit Thresholds',
    detail: '6–8 pts = warning letter; 9–14 pts = 2nd warning letter / possible MTO interview; 15+ pts = 30-day suspension, then points reset to 7.',
    examTrap: 'Full Class G resets to 7 after a 30-day suspension (vs novice G1/G2 resetting to 4 after a 60-day suspension).',
  },
  {
    id: 'num-escalating',
    group: 'demerits-impaired',
    value: '30d / 90d / Cancel',
    label: 'Novice Escalating Sanctions & Distracted Driving',
    detail: 'Any G1/G2 condition breach, single 4+ point offence, or distracted driving conviction: 30-day suspension (1st), 90 days (2nd), licence cancellation & GLS removal (3rd). Novice distracted driving gives 0 demerit points (full G gets 3 pts).',
  },
  {
    id: 'num-warn-2026',
    group: 'demerits-impaired',
    value: '7 / 14 / 30 days',
    label: 'Warn-Range (0.05–0.079) & Zero-Tolerance Roadside Suspensions (Eff. Jan 1, 2026)',
    detail: 'Effective January 1, 2026, immediate roadside suspensions are 7 days (1st), 14 days (2nd), and 30 days (3rd) within a 10-year look-back window.',
    examTrap: 'Updated from the old 3 / 7 / 30-day schedule effective Jan 1, 2026! Criminal 0.08+ BAC / refusal remains immediate 90-day suspension + 7-day impound.',
  },
  {
    id: 'num-interlock-july2026',
    group: 'demerits-impaired',
    value: '6-mo "P" / 9-mo',
    label: 'Post-Conviction Interlock & "P" Condition (Eff. July 1, 2026)',
    detail: 'For Criminal Code impaired offences on/after July 1, 2026: compliant 1st-time offenders installing interlock within 30 days can reduce interlock from 12 to 9 months, followed by a mandatory minimum 6-month "P" zero-alcohol/zero-drug condition.',
  },

  // Lights, Move Over & $5,000 Crash
  {
    id: 'num-collision-5000',
    group: 'lights-collisions',
    value: '$5,000',
    label: 'Mandatory Collision Reporting Threshold (Eff. Jan 1, 2025)',
    detail: 'Must report to police/CRC if combined damage to ALL vehicles and property exceeds $5,000 — OR immediately for ANY injury, public property damage, or suspected crime.',
    examTrap: 'Raised from $2,000 to $5,000 on Jan 1, 2025. Outdated G1 apps still list $2,000!',
  },
  {
    id: 'num-headlights-time',
    group: 'lights-collisions',
    value: '30 min / 150 m',
    label: 'Mandatory Full Headlights & Tail Lights',
    detail: 'Required from 30 minutes before sunset until 30 minutes after sunrise, and anytime visibility is under 150 metres.',
  },
  {
    id: 'num-highbeams',
    group: 'lights-collisions',
    value: '150 m / 60 m',
    label: 'Dim High Beams to Low Beams',
    detail: 'Switch to low beams within 150 metres of oncoming traffic and within 60 metres when following behind another vehicle.',
  },
  {
    id: 'num-follow-emergency',
    group: 'lights-collisions',
    value: '150 m',
    label: 'Following Emergency Vehicles',
    detail: 'Never follow closer than 150 metres behind a fire truck or ambulance responding to a call.',
  },
  {
    id: 'num-move-over-2027',
    group: 'lights-collisions',
    value: '1 Full Lane',
    label: 'Expanded Move Over Law (Amber Work Vehicles Eff. January 1, 2027)',
    detail: 'Slow down and leave a full lane (when safe on multi-lane roads) for stopped emergency vehicles, tow trucks, and (effective January 1, 2027) stopped highway maintenance, utility, waste collection, and roadside assistance vehicles with flashing amber lights.',
    examTrap: 'Stopped amber work vehicles = slow down & move over (do NOT pull over and stop like for approaching red/blue emergency vehicles!).',
  },
]
