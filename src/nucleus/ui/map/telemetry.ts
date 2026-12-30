import { element } from '../dom'
import {
  beamCycle,
  firmwareAddress,
  firmwareFillMs,
  firmwareScroll,
  secondsPerLine,
} from '../firmware'

type Instruction = [opcode: string, operands: string, flags: string, note?: string]

const program: Instruction[] = [
  ...beamCycle.map<Instruction>(([, op, args, , flags]) => [op, args, flags]),
  ['OUT', '[RING.A], R2', '01000000', '主加速器'],
  ['LD.V', 'V2, [ORBIT + R3]', '00001101', '粒子軌道'],
  ['DOT', 'F1, V2, V0', '00100000'],
  ['PHASE', 'R4, V2.y', '00010010', '電圧位相'],
  ['XOR', 'R4, R4, 0x8000', '10000000', '位相反転'],
  ['ST', '[BIAS], R4', '00001001'],
  ['IN', 'R5, [COIL.A]', '01010100', '高電圧危険'],
  ['IN', 'R6, [COIL.B]', '01010100'],
  ['SUB', 'R5, R5, R6', '00000000'],
  ['SYNC', 'CLK.03', '00000011'],
  ['IN', 'R6, [CLK.03]', '10110010'],
  ['IN', 'R7, [CLK.03]', '10110001'],
  ['SUB', 'R7, R7, R6', '11111111'],
  ['ST', '[DRIFT], R7', '00000000'],
  ['LD.V', 'V3, [TRACK + R2]', '00100110', '荷電粒子'],
  ['ADD', 'V3, V3, V2', '00010010', '軌道移動'],
  ['MASK', 'R4, R3, 0x00FF', '00000011'],
  ['OUT', '[GATE.A], R4', '00001100', '電荷移動'],
  ['IN', 'R0, [VAC.01]', '00000000'],
  ['IN', 'R1, [VAC.02]', '00000000'],
  ['OUT', '[VOID], 0x00', '00000000'],
  ['IN', 'R7, [VOID]', '00000001'],
  ['CMP', 'R7, [CREW.ID]', '00000000'],
  ['ST', '[ECHO + R3], R7', '00100000'],
  ['SYNC', 'CLK.01', '00000001'],
  ['PHASE', 'R2, V3.x', '00111000', '電圧位相'],
  ['OUT', '[RING.B], R2', '01000000', '主加速器'],
  ['JMP', firmwareAddress(0), '00000000'],
]

export function mountFirmware(host: HTMLElement) {
  const listing = element('div')
  for (const [i, [op, args, flags, note]] of program.entries()) {
    const line = element('div', null, 'map-instruction')
    const status = element('span', flags)
    if (note && Math.random() < 0.75) {
      status.lang = 'ja'
      status.textContent = note
    }
    line.append(
      element('span', firmwareAddress(i)),
      element('span', op),
      element('span', args),
      status,
    )
    listing.append(line)
  }

  // Clip the loop to one screen so the leading row enters from below.
  const feed = element('div', null, 'map-feed')
  const roll = element('div')
  roll.append(listing, listing.cloneNode(true))
  feed.append(roll)
  host.append(feed)
  const height = host.clientHeight
  const lineHeight = listing.offsetHeight / program.length
  const entry = Array.from({ length: 16 }, (_, i) => {
    const y = height - firmwareScroll((i / 15) * firmwareFillMs, height, lineHeight)
    return `translateY(${y}px)`
  })
  feed.animate({ transform: entry }, { duration: firmwareFillMs })
  roll.animate(
    { transform: ['translateY(0)', 'translateY(-50%)'] },
    {
      duration: program.length * secondsPerLine * 1000,
      delay: firmwareFillMs,
      iterationStart: Math.random(),
      fill: 'backwards',
      iterations: Infinity,
    },
  )

  return (duration: number) =>
    feed.animate({ maskPosition: ['0 0%', '0 100%'] }, { duration, fill: 'forwards' })
}
