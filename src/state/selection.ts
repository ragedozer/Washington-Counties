import { ALL_FIPS, COUNTIES } from '../data/counties';

/**
 * FIPS → group id. Only group 1 ("selected") exists today; the record shape
 * leaves room for multiple color groups later without changing storage.
 */
export type Selection = Record<string, number>;

export const SELECTED = 1;

export const isSelected = (sel: Selection, fips: string) => sel[fips] === SELECTED;

export const selectableFips = (): string[] => ALL_FIPS;

export const selectedCount = (sel: Selection) => ALL_FIPS.filter((f) => isSelected(sel, f)).length;

export function sanitizeSelection(input: unknown): Selection {
  const out: Selection = {};
  if (!input || typeof input !== 'object') return out;
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (COUNTIES[k] && v === SELECTED) out[k] = SELECTED;
  }
  return out;
}
