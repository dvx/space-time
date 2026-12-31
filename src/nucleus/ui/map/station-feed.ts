import { utils } from 'animejs'
import { completed } from '../../campaign/progress'
import { storyText } from '../../story'

export type Transmission = { command: string; lines: string[]; kind?: 'fact' | 'radio' | 'report' }

// Only the insignia advances this list. Ambient transmissions have their own queue.
const facts = ['clearance', 'light', 'walk', 'laser', 'commute']
let factIndex = 0
function factKey() {
  // Special replies occupy disjoint ranges and leave the regular rotation intact.
  const roll = utils.random(1, 100)
  if (roll <= 4) return 'signal'
  if (roll <= 14) return 'restricted'
  const key = facts[factIndex]
  factIndex = (factIndex + 1) % facts.length
  return key
}

export function nextFact(): Transmission {
  const lines = storyText('station-facts', factKey()).split('\n')
  return { command: 'FACT', kind: 'fact', lines }
}

function monitor(channel: string, key: string): Transmission {
  return {
    command: 'MONITOR /CH ' + channel,
    lines: storyText('console', key).split('\n'),
    kind: 'radio',
  }
}

const routine: Transmission[] = [
  {
    command: 'SERVICE /KT-07',
    lines: [
      ' FAULT     AUDIBLE HUM',
      ' ACTION    REPLACED BALLAST',
      ' RESULT    AUDIBLE HUM',
      ' STATUS    WITHIN TOLERANCE',
    ],
  },
  {
    command: 'STORES /DAILY',
    lines: [
      ' 07:42  VOSS    SCREWDRIVER, FLAT',
      ' 07:46  VOSS    SCREWDRIVER, PHILLIPS',
      ' 07:51  FULLER  LOCK, INSTRUMENT CASE',
    ],
  },
  monitor('03', 'fuses'),
  monitor('02', 'lunch'),
  {
    command: 'PERSONNEL /QUERY',
    lines: [
      ' EMPLOYEE LOCATION       KEPLER-125/B',
      ' TRAVEL REIMBURSEMENT    DENIED',
      ' REASON                  LOCAL COMMUTE',
    ],
  },
]

const darkFrame: Transmission = {
  command: 'CAMERA /DARKFRAME',
  lines: [
    ' SHUTTER                      CLOSED',
    ' EXPOSURE                     30 SEC',
    ' PROCESSING                       OK',
    ' CONSTELLATIONS IDENTIFIED        04',
  ],
}

const incoming: Transmission = {
  command: 'SURVEY /TRACK 771',
  lines: [
    ' 03:15:00    WIDTH    0.02 DEG',
    ' 03:15:10    WIDTH    0.04 DEG',
    ' 03:15:20    WIDTH    0.08 DEG',
    ' 03:15:30    WIDTH    0.16 DEG',
    ' BEARING UNCHANGED',
  ],
}

// Carry the rotation across visits, without storing anything in the campaign.
const queue: Transmission[] = []
let last: Transmission | undefined
export function nextTransmission() {
  if (!queue.length) {
    const anomalies = [darkFrame]
    if (completed('5.08')) anomalies.push(monitor('06', 'negative'))
    if (completed('8.07')) anomalies.push(incoming)
    queue.push(...routine, anomalies[utils.random(0, anomalies.length - 1)])
    utils.shuffle(queue)
    if (queue.at(-1)?.command === last?.command) queue.reverse()
  }
  last = queue.pop()!
  return last
}
