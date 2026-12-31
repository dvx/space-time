export const intro = {
  start: '0.00',
  letter: ['0.01', '0.02', '1.01'],
  pages: ['letter', 'signed', 'scan', 'offer', 'beam', 'planet'],
} as const

// Audio cues in milliseconds, before the camera's time remap.
export function flightCalls(beamMs: number, welcomeMs: number) {
  return [
    [570, 7300, 'pilot-id'],
    [7760, 9250, 'pilot-approach'],
    [9250, 10750, 'pilot-clearance'],
    [10750, 12580, 'pilot-codes'],
    [12580, 13200, 'pilot-over'],
    [14800, 17100, 'tower-id'],
    [17300, 18400, 'tower-codes'],
    [18600, 20400, 'tower-bay'],
    [beamMs, welcomeMs + 880, 'chime'],
    [welcomeMs + 880, welcomeMs + 5750, 'ja-welcome'],
    [welcomeMs + 6300, welcomeMs + 8100, 'ja-stay'],
    [welcomeMs + 8650, welcomeMs + 11950, 'en-welcome'],
    [welcomeMs + 12250, welcomeMs + 13650, 'en-stay'],
  ] as const
}
