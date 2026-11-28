export type ChatMode = 'normal' | 'debug' | 'generate';

export type UiLanguage = 'en' | 'ar';

export type Theme = 'light' | 'dark';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  mode: ChatMode;
  createdAt: number;
  isError?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  mode: ChatMode;
  messages: ChatMessageItem[];
  createdAt: number;
  updatedAt: number;
}
