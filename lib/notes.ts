import { HOLD, REST } from "./melody-sample";

export interface StepNote {
  pitch: number;
  /** in sixteenth-note steps */
  start: number;
  length: number;
}

/** Melody tokens as notes, measured in steps. */
export function parseTokens(tokens: number[]): StepNote[] {
  const notes: StepNote[] = [];
  let open: StepNote | null = null;
  tokens.forEach((token, start) => {
    if (token === REST) open = null;
    else if (token === HOLD) {
      if (open) open.length++;
    } else notes.push((open = { pitch: token, start, length: 1 }));
  });
  return notes;
}
