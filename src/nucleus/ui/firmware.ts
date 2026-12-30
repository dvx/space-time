// Shared by the Synth's CRT and the station readout. Instructions occupy four bytes.
export const secondsPerLine = 0.72
export const firmwareFillMs = 246

// Feed a full screen from below, easing into the normal line speed.
export function firmwareScroll(elapsedMs: number, height: number, lineHeight: number) {
  const fill = Math.min(elapsedMs / firmwareFillMs, 1)
  const speed = lineHeight / (secondsPerLine * 1000)
  return elapsedMs * speed + (height - firmwareFillMs * speed) * fill * (2 - fill)
}

export function firmwareAddress(index: number) {
  return '0x' + (0x7c00 + index * 4).toString(16).toUpperCase()
}

// Bytes, opcode, operands, bus, flags
export const beamCycle = [
  ['10 00 A0 00', 'IN', 'R0, [BEAM.A]', 'A4C1 00FE', '11111110'],
  ['10 01 A0 04', 'IN', 'R1, [BEAM.B]', '3B08 00FD', '11111101'],
  ['21 00 F0 08', 'LD.V', 'V0, [FIELD + 0x08]', 'F017 310A', '00001010'],
  ['21 01 F0 10', 'LD.V', 'V1, [FIELD + 0x10]', 'DA74 310B', '00001011'],
  ['43 00 00 01', 'DOT', 'F0, V0, V1', 'C0DE 7140', '01000000'],
  ['32 02 00 00', 'MOV', 'R2, F0', '008F 7000', '00000000'],
  ['65 00 00 00', 'PHASE', 'R0, V0.x', '5E71 0208', '00001000'],
  ['65 01 00 01', 'PHASE', 'R1, V0.y', 'B33C 0209', '00001001'],
  ['39 02 00 01', 'ADD', 'R2, R2, 0x01', '0041 1801', '00000001'],
  ['71 02 00 01', 'FUSE', 'R2, R0, R1', 'F2A9 FF0C', '00001100'],
  ['42 03 0F FF', 'MASK', 'R3, R2, 0x0FFF', '0FFF 8003', '00000011'],
  ['49 03 A4 C1', 'XOR', 'R3, R3, 0xA4C1', 'A4C1 040F', '00001111'],
  ['24 02 B0 03', 'ST', '[LATTICE + R3], R2', 'BB32 2000', '00000000'],
  ['0C 00 00 02', 'SYNC', 'CLK.02', '7C10 0002', '00000010'],
] as const
