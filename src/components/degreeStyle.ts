/**
 * UI-only helper: maps a chord degree (e.g. "b3", "#5", "9") to a visual
 * category so the fretboard can colour-code root/3rd/5th/7th/extension
 * consistently. This is presentation logic, not music theory, which is why
 * it lives in components/ rather than theory/.
 */
import type { ChordDegree } from '../theory/types';

export type DegreeCategory = 'root' | 'third' | 'fifth' | 'seventh' | 'sixth' | 'sus' | 'extension';

export function degreeCategory(degree: ChordDegree): DegreeCategory {
  const base = degree.replace(/[#b]/g, '');
  switch (base) {
    case '1': return 'root';
    case '3': return 'third';
    case '5': return 'fifth';
    case '7': return 'seventh';
    case '6': return 'sixth';
    case '2': case '4': return 'sus';
    default: return 'extension'; // 9, 11, 13
  }
}

export const DEGREE_LABELS: Record<DegreeCategory, string> = {
  root: 'Root',
  third: '3rd',
  fifth: '5th',
  seventh: '7th',
  sixth: '6th',
  sus: 'Sus tone',
  extension: 'Extension (9/11/13)',
};
