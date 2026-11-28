import type { ChatMode, Conversation, Theme, UiLanguage } from '../types/chat';

const KEYS = {
  CONVERSATIONS: 'qalam_conversations_v1',
  ACTIVE_ID: 'qalam_active_conversation_v1',
  THEME: 'qalam_theme',
  UI_LANG: 'qalam_ui_lang',
  MODE: 'qalam_preferred_mode',
} as const;

export function loadConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(KEYS.CONVERSATIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (c): c is Conversation =>
        Boolean(c) &&
        typeof c.id === 'string' &&
        typeof c.title === 'string' &&
        Array.isArray(c.messages)
    );
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(KEYS.CONVERSATIONS, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadActiveConversationId(): string | null {
  try {
    return localStorage.getItem(KEYS.ACTIVE_ID);
  } catch {
    return null;
  }
}

export function saveActiveConversationId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(KEYS.ACTIVE_ID, id);
    } else {
      localStorage.removeItem(KEYS.ACTIVE_ID);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem(KEYS.THEME);
    if (stored === 'dark' || stored === 'light') return stored;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(KEYS.THEME, theme);
  } catch {
    // Ignore
  }
}

export function loadInitialUiLanguage(): UiLanguage {
  try {
    const stored = localStorage.getItem(KEYS.UI_LANG);
    if (stored === 'ar' || stored === 'en') return stored;
  } catch {
    // Ignore
  }
  return 'en';
}

export function saveUiLanguage(lang: UiLanguage): void {
  try {
    localStorage.setItem(KEYS.UI_LANG, lang);
  } catch {
    // Ignore
  }
}

export function loadPreferredMode(): ChatMode {
  try {
    const stored = localStorage.getItem(KEYS.MODE);
    if (stored === 'normal' || stored === 'debug' || stored === 'generate') {
      return stored;
    }
  } catch {
    // Ignore
  }
  return 'normal';
}

export function savePreferredMode(mode: ChatMode): void {
  try {
    localStorage.setItem(KEYS.MODE, mode);
  } catch {
    // Ignore
  }
}
