export const intro = {
  start: '0.00',
  letter: ['0.01', '0.02', '1.01'],
  pages: ['letter', 'signed', 'scan', 'offer', 'beam', 'planet'],
} as const

// Audio cues in milliseconds, before the camera's time remap.
export function flightCalls(beamMs: number, welcomeMs: number) {
  return [
    [570, 4320, 'pilot-id'],
    [4780, 6160, 'pilot-approach'],
    [6160, 7590, 'pilot-clearance'],
    [7590, 9420, 'pilot-codes'],
    [9420, 10040, 'pilot-over'],
    // The confirmation codes and the pause before the reply play without captions.
    [15100, 17290, 'tower-id'],
    [17290, 19440, 'tower-codes'],
    [19440, 22720, 'tower-clearance'],
    [22720, 24020, 'tower-bay'],
    [beamMs, welcomeMs + 880, 'chime'],
    [welcomeMs + 880, welcomeMs + 5750, 'ja-welcome'],
    [welcomeMs + 6300, welcomeMs + 8100, 'ja-stay'],
    [welcomeMs + 8650, welcomeMs + 11950, 'en-welcome'],
    [welcomeMs + 12250, welcomeMs + 13650, 'en-stay'],
  ] as const
}
