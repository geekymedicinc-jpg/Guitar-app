/**
 * Tiny localStorage wrapper for saving custom tunings and last-used settings.
 * Wrapped in try/catch because localStorage can be unavailable (private
 * browsing, some embedded webviews) - in that case we just silently no-op.
 */

const STORAGE_KEY = 'fretboard-app:v1';

export interface CustomTuning {
  id: string;
  name: string;
  tuningNoteNames: string[];
  frets: number;
}

export interface SavedSettings {
  customTunings: CustomTuning[];
  lastInstrumentId?: string;
}

const DEFAULT_SETTINGS: SavedSettings = { customTunings: [] };

export function loadSettings(): SavedSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: SavedSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore - storage not available
  }
}

export function saveCustomTuning(tuning: CustomTuning): SavedSettings {
  const settings = loadSettings();
  const withoutExisting = settings.customTunings.filter((t) => t.id !== tuning.id);
  const updated = { ...settings, customTunings: [...withoutExisting, tuning] };
  saveSettings(updated);
  return updated;
}

export function deleteCustomTuning(id: string): SavedSettings {
  const settings = loadSettings();
  const updated = { ...settings, customTunings: settings.customTunings.filter((t) => t.id !== id) };
  saveSettings(updated);
  return updated;
}
