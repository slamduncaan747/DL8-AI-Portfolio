/**
 * One real run of Melody Diffuser: the 64 gestures that went in and the 64
 * tokens that came out (MIDI pitch, 128 = hold the note, 129 = rest).
 */
export const HOLD = 128;
export const REST = 129;

const R = REST;
const H = HOLD;

export const SAMPLE_GESTURES = [
  0, 0, 2, 2, 3, 2, 7, 5, 1, 1, 5, 0, 0, 2, 3, 2,
  2, 5, 7, 2, 2, 5, 1, 0, 0, 1, 2, 2, 5, 3, 0, 5,
  2, 2, 5, 0, 2, 2, 7, 5, 2, 1, 1, 2, 5, 3, 4, 5,
  0, 5, 0, 1, 7, 0, 2, 2, 2, 7, 4, 5, 1, 2, 5, 5,
];

export const SAMPLE_MELODY = [
  R, R, 62, 63, 67, 68, 61, 60, 60, 60, 58, R, R, 60, 63, 65,
  67, 65, 53, 55, 56, 55, 55, R, R, 55, 57, 58, 57, 60, R, 58,
  60, 62, 60, R, 62, 63, 55, 53, 55, 55, 55, 57, 55, 58, 67, 65,
  H, 63, H, 63, 53, R, 55, 57, 58, 51, 63, 62, 62, 63, 62, 60,
];
