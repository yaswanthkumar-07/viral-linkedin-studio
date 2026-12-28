import { APP_LIMITS } from '../shared/constants';
import type {
  CalendarSlot,
  HistoryItem,
  JournalEntry,
  PersonalBrand,
  WritingDNA,
} from '../shared/schema';

const KEYS = {
  history: 'vls_v1_history',
  brand: 'vls_v1_brand',
  dna: 'vls_v1_dna',
  journal: 'vls_v1_journal',
  calendar: 'vls_v1_calendar',
  settings: 'vls_v1_settings',
} as const;

export interface AppSettings {
  defaultTimezone: string;
  defaultLanguage: 'en' | 'te' | 'hi';
  onboardingDismissed: boolean;
  historyLimit: number;
}

export const DEFAULT_BRAND: PersonalBrand = {
  name: '',
  headline: '',
  education: '',
  skills: [],
  interests: [],
  careerGoals: '',
  projects: [],
  certifications: [],
  internships: [],
  targetAudience: 'Students, recruiters, and fellow builders',
  preferredLanguage: 'en',
  networkingObjective: '',
};

export const DEFAULT_DNA: WritingDNA = {
  formality: 55,
  sentenceLength: 'balanced',
  technicalDepth: 'moderate',
  emojiUsage: 'minimal',
  hashtagCount: 4,
  preferredLength: 'medium',
  hookPreference: 'concise_fact',
  closingStyle: 'question',
  firstPersonVoice: true,
  samples: [],
};

export const DEFAULT_SETTINGS: AppSettings = {
  defaultTimezone: 'Asia/Kolkata',
  defaultLanguage: 'en',
  onboardingDismissed: false,
  historyLimit: APP_LIMITS.LEGACY_HISTORY_LIMIT,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const storage = {
  getHistory: (): HistoryItem[] => readJson<HistoryItem[]>(KEYS.history, []),
  saveHistory: (items: HistoryItem[], limit = APP_LIMITS.MAX_HISTORY_ITEMS): void => {
    writeJson(KEYS.history, items.slice(0, Math.min(limit, APP_LIMITS.MAX_HISTORY_ITEMS)));
  },
  clearHistory: (): void => {
    window.localStorage.removeItem(KEYS.history);
  },

  getBrand: (): PersonalBrand => ({ ...DEFAULT_BRAND, ...readJson<Partial<PersonalBrand>>(KEYS.brand, {}) }),
  saveBrand: (b: PersonalBrand): void => {
    writeJson(KEYS.brand, b);
  },

  getDNA: (): WritingDNA => ({ ...DEFAULT_DNA, ...readJson<Partial<WritingDNA>>(KEYS.dna, {}) }),
  saveDNA: (d: WritingDNA): void => {
    writeJson(KEYS.dna, d);
  },

  getJournal: (): JournalEntry[] => readJson<JournalEntry[]>(KEYS.journal, []),
  saveJournal: (entries: JournalEntry[]): void => {
    writeJson(KEYS.journal, entries.slice(0, 200));
  },

  getCalendar: (): CalendarSlot[] => readJson<CalendarSlot[]>(KEYS.calendar, []),
  saveCalendar: (slots: CalendarSlot[]): void => {
    writeJson(KEYS.calendar, slots.slice(0, 120));
  },

  getSettings: (): AppSettings => ({ ...DEFAULT_SETTINGS, ...readJson<Partial<AppSettings>>(KEYS.settings, {}) }),
  saveSettings: (s: AppSettings): void => {
    writeJson(KEYS.settings, s);
  },

  getUsageBytes: (): number => {
    let total = 0;
    for (const k of Object.values(KEYS)) {
      const val = window.localStorage.getItem(k);
      if (val) total += new Blob([val]).size;
    }
    return total;
  },

  exportAll: (): string => {
    const payload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      app: 'Viral LinkedIn Studio',
      history: storage.getHistory(),
      brand: storage.getBrand(),
      dna: storage.getDNA(),
      journal: storage.getJournal(),
      calendar: storage.getCalendar(),
      settings: storage.getSettings(),
    };
    return JSON.stringify(payload, null, 2);
  },

  importAll: (jsonRaw: string): { ok: true } | { ok: false; error: string } => {
    try {
      const parsed = JSON.parse(jsonRaw) as Record<string, unknown>;
      if (Array.isArray(parsed.history)) storage.saveHistory(parsed.history as HistoryItem[]);
      if (parsed.brand && typeof parsed.brand === 'object') storage.saveBrand({ ...DEFAULT_BRAND, ...(parsed.brand as Partial<PersonalBrand>) });
      if (parsed.dna && typeof parsed.dna === 'object') storage.saveDNA({ ...DEFAULT_DNA, ...(parsed.dna as Partial<WritingDNA>) });
      if (Array.isArray(parsed.journal)) storage.saveJournal(parsed.journal as JournalEntry[]);
      if (Array.isArray(parsed.calendar)) storage.saveCalendar(parsed.calendar as CalendarSlot[]);
      if (parsed.settings && typeof parsed.settings === 'object') storage.saveSettings({ ...DEFAULT_SETTINGS, ...(parsed.settings as Partial<AppSettings>) });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse backup JSON file.' };
    }
  },

  clearAll: (): void => {
    for (const k of Object.values(KEYS)) {
      window.localStorage.removeItem(k);
    }
  },
};
