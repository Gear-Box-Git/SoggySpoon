/** Written by tools/audio/make_audio.py. Lengths and beats in seconds; key in half steps from C. */
export const PAD = 0.08;
export const TUNE = {
  home: { secs: 57.6, beat: 0.6, key: -5 },   // Kettle's On
  wharf: { secs: 49.655167, beat: 0.517241, key: 0 },   // Mallow Wharf Shuffle
  bend: { secs: 45.714292, beat: 0.47619, key: 2 },   // Willow Letting Go
  lock: { secs: 48.0, beat: 0.75, key: 4 },   // Lamp on the Lock Gate
  kiln: { secs: 54.0, beat: 0.375, key: 5 },   // The Fussy Potters
  tunnel: { secs: 45.0, beat: 0.46875, key: -3 },   // Half a Mile of Dark
  frost: { secs: 41.739125, beat: 0.434783, key: -2 },   // Skates on the Cut
  rush: { secs: 50.526313, beat: 0.394737, key: 2 },   // Six Minutes to Opening
  fest: { secs: 45.714292, beat: 0.47619, key: -3 },   // Bunting Hornpipe
} as const;
export type Tune = keyof typeof TUNE;
