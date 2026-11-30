import { presetCodes } from './shiftCodes';
import type { ShiftCode } from './types';

/** The Day/Evening/Night preset with stable ids: d, e, n, o, al, t. */
export function denCodes(): ShiftCode[] {
  const ids = ['d', 'e', 'n', 'o', 'al', 't'];
  let i = 0;
  return presetCodes('den', () => ids[i++]!);
}
