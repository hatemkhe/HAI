import type { ChatMode, UiLanguage } from '../types/chat';

export interface TranslationBundle {
  newChat: string;
  searchChats: string;
  savedChats: string;
  noSavedChats: string;
  noSearchResults: string;
  clearAll: string;
  confirmClearAll: string;
  cancel: string;
  deleteChat: string;
  renameChat: string;
  save: string;
  openSidebar: string;
  closeSidebar: string;
  switchToLight: string;
  switchToDark: string;
  languageLabel: string;
  modes: Record<
    ChatMode,
    {
      label: string;
      shortLabel: string;
      description: string;
      placeholder: string;
    }
  >;
  welcomeTitle: string;
  welcomeSubtitle: string;
  multilingualNote: string;
  send: string;
  stop: string;
  copy: string;
  copied: string;
  regenerate: string;
  you: string;
  assistant: string;
  thinking: string;
  messagesCount: (count: number) => string;
  today: string;
  yesterday: string;
  older: string;
  footerCredit: string;
  genericError: string;
  inputHint: string;
}

export const TRANSLATIONS: Record<UiLanguage, TranslationBundle> = {
  en: {
    newChat: 'New Chat',
    searchChats: 'Search conversations...',
    savedChats: 'Saved on this device',
    noSavedChats: 'No saved conversations yet. Start a chat and it will be stored locally on your device.',
    noSearchResults: 'No matching conversations found.',
    clearAll: 'Clear all',
    confirmClearAll: 'Delete all?',
    cancel: 'Cancel',
    deleteChat: 'Delete conversation',
    renameChat: 'Rename conversation',
    save: 'Save',
    openSidebar: 'Open conversations',
    closeSidebar: 'Close conversations',
    switchToLight: 'Light theme',
    switchToDark: 'Dark theme',
    languageLabel: 'العربية',
    modes: {
      normal: {
        label: 'Normal',
        shortLabel: 'Normal',
        description: 'Everyday multilingual Q&A, writing, summarization, and translation.',
        placeholder: 'Ask anything in any language...',
      },
      debug: {
        label: 'Code Debugging',
        shortLabel: 'Debug',
        description: 'Paste buggy code or errors to pinpoint root causes and get clean fixes.',
        placeholder: 'Paste your code or error message to debug...',
      },
      generate: {
        label: 'Code Generation',
        shortLabel: 'Generate',
        description: 'Generate clean, production-ready components, APIs, algorithms, and scripts.',
        placeholder: 'Describe the code or feature you want to build...',
      },
    },
    welcomeTitle: 'How can I help you today?',
    welcomeSubtitle: 'Ask in any language, debug errors, or generate clean code. Everything stays saved on your device.',
    multilingualNote: 'Multilingual · Saved Locally',
    send: 'Send',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Copied',
    regenerate: 'Regenerate',
    you: 'You',
    assistant: 'AI',
    thinking: 'Thinking...',
    messagesCount: (count: number) => `${count} ${count === 1 ? 'msg' : 'msgs'}`,
    today: 'Today',
    yesterday: 'Yesterday',
    older: 'Previous',
    footerCredit: 'Created by : Khemamssa Hatem',
    genericError: 'Something went wrong while contacting the AI model. Please try again.',
    inputHint: 'Enter to send · Shift + Enter for new line',
  },
  ar: {
    newChat: 'محادثة جديدة',
    searchChats: 'ابحث في المحادثات...',
    savedChats: 'محفوظة على جهازك',
    noSavedChats: 'لا توجد محادثات محفوظة بعد. ابدأ محادثة وسيتم حفظها تلقائياً على جهازك.',
    noSearchResults: 'لم يتم العثور على محادثات مطابقة.',
    clearAll: 'مسح الكل',
    confirmClearAll: 'تأكيد المسح؟',
    cancel: 'إلغاء',
    deleteChat: 'حذف المحادثة',
    renameChat: 'إعادة تسمية',
    save: 'حفظ',
    openSidebar: 'فتح سجل المحادثات',
    closeSidebar: 'إغلاق السجل',
    switchToLight: 'المظهر الفاتح',
    switchToDark: 'المظهر الداكن',
    languageLabel: 'English',
    modes: {
      normal: {
        label: 'الطبيعي',
        shortLabel: 'الطبيعي',
        description: 'محادثة عامة متعددة اللغات، تلخيص، ترجمة، وإجابات دقيقة.',
        placeholder: 'اسأل أي شيء بأي لغة...',
      },
      debug: {
        label: 'تصحيح الأكواد',
        shortLabel: 'تصحيح',
        description: 'ألصق الكود أو رسالة الخطأ لتحديد السبب الجذري والحصول على الحل الصحيح.',
        placeholder: 'ألصق الكود البرمجي أو رسالة الخطأ لتصحيحه...',
      },
      generate: {
        label: 'إنشاء الأكواد',
        shortLabel: 'إنشاء',
        description: 'كتابة أكواد برمجية نظيفة، مكونات جاهزة، واجهات API، وخوارزميات.',
        placeholder: 'صف الكود أو الميزة التي تريد إنشاءها...',
      },
    },
    welcomeTitle: 'كيف يمكنني مساعدتك اليوم؟',
    welcomeSubtitle: 'اسأل بأي لغة، صحّح الأكواد البرمجية، أو أنشئ أكواداً جديدة. يتم حفظ محادثاتك محلياً على جهازك.',
    multilingualNote: 'متعدد اللغات · محفوظ محلياً',
    send: 'إرسال',
    stop: 'إيقاف',
    copy: 'نسخ',
    copied: 'تم النسخ',
    regenerate: 'إعادة التوليد',
    you: 'أنت',
    assistant: 'المساعد',
    thinking: 'جارٍ التفكير...',
    messagesCount: (count: number) => `${count} ${count === 1 ? 'رسالة' : 'رسائل'}`,
    today: 'اليوم',
    yesterday: 'أمس',
    older: 'سابقاً',
    footerCredit: 'Created by : Khemamssa Hatem',
    genericError: 'حدث خطأ أثناء الاتصال بالنموذج. يرجى المحاولة مرة أخرى.',
    inputHint: 'Enter للإرسال · Shift + Enter لسطر جديد',
  },
};
