import {
  Bug,
  Code2,
  Globe,
  MessageCircle,
  Moon,
  PanelLeft,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatMessage } from './components/ChatMessage';
import { Composer } from './components/Composer';
import { Sidebar } from './components/Sidebar';
import { TRANSLATIONS } from './i18n/translations';
import type {
  ChatMessageItem,
  ChatMode,
  Conversation,
  Theme,
  UiLanguage,
} from './types/chat';
import {
  loadActiveConversationId,
  loadConversations,
  loadInitialTheme,
  loadInitialUiLanguage,
  loadPreferredMode,
  saveActiveConversationId,
  saveConversations,
  savePreferredMode,
  saveTheme,
  saveUiLanguage,
} from './utils/storage';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function buildTitleFromPrompt(prompt: string): string {
  const singleLine = prompt.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= 48) return singleLine;
  return `${singleLine.slice(0, 45).trimEnd()}...`;
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    loadConversations()
  );
  const [activeId, setActiveId] = useState<string | null>(() => {
    const savedActive = loadActiveConversationId();
    const all = loadConversations();
    if (savedActive && all.some((c) => c.id === savedActive)) {
      return savedActive;
    }
    return null;
  });
  const [theme, setTheme] = useState<Theme>(() => loadInitialTheme());
  const [uiLanguage, setUiLanguage] = useState<UiLanguage>(() =>
    loadInitialUiLanguage()
  );
  const [mode, setMode] = useState<ChatMode>(() => loadPreferredMode());
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [streamingConvId, setStreamingConvId] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef(true);
  const scrollRafRef = useRef<number | null>(null);

  const t = TRANSLATIONS[uiLanguage];

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Sync lang & dir on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.lang = uiLanguage;
    root.dir = uiLanguage === 'ar' ? 'rtl' : 'ltr';
    saveUiLanguage(uiLanguage);
  }, [uiLanguage]);

  // Debounce localStorage writes during active streaming so UI stays 60fps smooth
  useEffect(() => {
    if (!streamingConvId) {
      saveConversations(conversations);
      return;
    }
    const timer = window.setTimeout(() => {
      saveConversations(conversations);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [conversations, streamingConvId]);

  // Ensure latest conversations flush if page unloads mid-stream
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveConversations(conversations);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [conversations]);

  // Persist active conversation id
  useEffect(() => {
    saveActiveConversationId(activeId);
  }, [activeId]);

  // Persist preferred mode
  useEffect(() => {
    savePreferredMode(mode);
  }, [mode]);

  const scheduleScrollToBottom = useCallback(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = scrollContainerRef.current;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    });
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 120;
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scheduleScrollToBottom();
    }
  }, [activeConversation?.messages, scheduleScrollToBottom]);

  const handleSelectConversation = (id: string) => {
    if (streamingConvId && streamingConvId !== id) {
      abortControllerRef.current?.abort();
      setStreamingConvId(null);
    }
    const target = conversations.find((c) => c.id === id);
    if (target) {
      setMode(target.mode);
    }
    setActiveId(id);
    shouldAutoScrollRef.current = true;
  };

  const handleNewChat = () => {
    if (streamingConvId) {
      abortControllerRef.current?.abort();
      setStreamingConvId(null);
    }
    setActiveId(null);
    setInput('');
  };

  const handleModeChange = (nextMode: ChatMode) => {
    setMode(nextMode);
    if (activeId) {
      setConversations((prev) =>
        prev.map((c) => (c.id === activeId ? { ...c, mode: nextMode } : c))
      );
    }
  };

  const handleDeleteConversation = (id: string) => {
    if (streamingConvId === id) {
      abortControllerRef.current?.abort();
      setStreamingConvId(null);
    }
    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
    }
  };

  const handleRenameConversation = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c))
    );
  };

  const handleClearAll = () => {
    if (streamingConvId) {
      abortControllerRef.current?.abort();
      setStreamingConvId(null);
    }
    setConversations([]);
    setActiveId(null);
  };

  const handleStopStreaming = () => {
    abortControllerRef.current?.abort();
    setStreamingConvId(null);
  };

  const streamAssistantReply = async (
    convId: string,
    historyForApi: { role: 'user' | 'model'; text: string }[],
    assistantMessageId: string,
    activeMode: ChatMode
  ) => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setStreamingConvId(convId);
    shouldAutoScrollRef.current = true;

    const appendText = (chunkText: string) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== convId) return conv;
          return {
            ...conv,
            updatedAt: Date.now(),
            messages: conv.messages.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, text: msg.text + chunkText }
                : msg
            ),
          };
        })
      );
    };

    const markError = (errorText: string) => {
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== convId) return conv;
          return {
            ...conv,
            updatedAt: Date.now(),
            messages: conv.messages.map((msg) =>
              msg.id === assistantMessageId
                ? {
                    ...msg,
                    text: msg.text ? `${msg.text}\n\n${errorText}` : errorText,
                    isError: true,
                  }
                : msg
            ),
          };
        })
      );
    };

    const processLines = (block: string): boolean => {
      const lines = block.split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const payload = line.slice(6).trim();
        if (payload === '[DONE]') {
          return true;
        }
        try {
          const parsed = JSON.parse(payload) as {
            text?: string;
            error?: string;
          };
          if (parsed.error) {
            markError(parsed.error);
            return true;
          }
          if (parsed.text) {
            appendText(parsed.text);
          }
        } catch {
          // Ignore partial JSON
        }
      }
      return false;
    };

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyForApi,
          mode: activeMode,
          uiLanguage,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errMessage = `${t.genericError} (HTTP ${response.status})`;
        try {
          const data = (await response.json()) as { error?: string };
          if (data?.error) errMessage = data.error;
        } catch {
          // fallback includes HTTP status
        }
        markError(errMessage);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        markError(t.genericError);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const event of events) {
          if (processLines(event)) {
            return;
          }
        }
      }

      if (buffer.trim()) {
        processLines(buffer);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      markError(t.genericError);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setStreamingConvId((current) => (current === convId ? null : current));
    }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || streamingConvId) return;

    setInput('');

    const now = Date.now();
    const userMessage: ChatMessageItem = {
      id: createId(),
      role: 'user',
      text,
      mode,
      createdAt: now,
    };

    const assistantMessage: ChatMessageItem = {
      id: createId(),
      role: 'model',
      text: '',
      mode,
      createdAt: now + 1,
    };

    let targetConvId = activeId;
    let historyForApi: { role: 'user' | 'model'; text: string }[] = [];

    if (!targetConvId || !activeConversation) {
      targetConvId = createId();
      const newConversation: Conversation = {
        id: targetConvId,
        title: buildTitleFromPrompt(text),
        mode,
        messages: [userMessage, assistantMessage],
        createdAt: now,
        updatedAt: now,
      };
      historyForApi = [{ role: 'user', text }];
      setConversations((prev) => [newConversation, ...prev]);
      setActiveId(targetConvId);
    } else {
      const priorMessages = activeConversation.messages
        .filter((m) => !m.isError && m.text.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.text }));
      historyForApi = [...priorMessages, { role: 'user', text }];

      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                mode,
                updatedAt: now,
                messages: [...c.messages, userMessage, assistantMessage],
              }
            : c
        )
      );
    }

    await streamAssistantReply(
      targetConvId,
      historyForApi,
      assistantMessage.id,
      mode
    );
  };

  const handleRegenerate = async () => {
    if (!activeConversation || streamingConvId) return;
    const msgs = activeConversation.messages;
    if (msgs.length === 0) return;

    let lastUserIdx = -1;
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].role === 'user') {
        lastUserIdx = i;
        break;
      }
    }
    if (lastUserIdx === -1) return;

    const keptMessages = msgs.slice(0, lastUserIdx + 1);
    const historyForApi = keptMessages
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    const newAssistantMsg: ChatMessageItem = {
      id: createId(),
      role: 'model',
      text: '',
      mode,
      createdAt: Date.now(),
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              mode,
              updatedAt: Date.now(),
              messages: [...keptMessages, newAssistantMsg],
            }
          : c
      )
    );

    await streamAssistantReply(
      activeConversation.id,
      historyForApi,
      newAssistantMsg.id,
      mode
    );
  };

  const ActiveModeIcon =
    mode === 'debug' ? Bug : mode === 'generate' ? Code2 : MessageCircle;

  const isCurrentlyStreaming = Boolean(
    streamingConvId && streamingConvId === activeConversation?.id
  );

  const lastModelMsgId = useMemo(() => {
    if (!activeConversation) return null;
    for (let i = activeConversation.messages.length - 1; i >= 0; i--) {
      if (activeConversation.messages[i].role === 'model') {
        return activeConversation.messages[i].id;
      }
    }
    return null;
  }, [activeConversation]);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-neutral-50 text-slate-900 transition-colors duration-200 dark:bg-[#0B0F17] dark:text-slate-100">
      {/* Saved Conversations Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        conversations={conversations}
        activeId={activeId}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        onDelete={handleDeleteConversation}
        onRename={handleRenameConversation}
        onClearAll={handleClearAll}
        t={t}
        uiLanguage={uiLanguage}
      />

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-neutral-50/90 px-3 backdrop-blur-md transition-colors duration-200 sm:px-5 dark:border-slate-800/80 dark:bg-[#0B0F17]/90">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarOpen((prev) => !prev)}
              aria-label={isSidebarOpen ? t.closeSidebar : t.openSidebar}
              title={isSidebarOpen ? t.closeSidebar : t.openSidebar}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors duration-150 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <PanelLeft className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeConversation && (
              <button
                type="button"
                onClick={handleNewChat}
                aria-label={t.newChat}
                title={t.newChat}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-100 md:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>{t.newChat}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setUiLanguage((prev) => (prev === 'en' ? 'ar' : 'en'))
              }
              className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Globe className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>{t.languageLabel}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
              title={theme === 'dark' ? t.switchToLight : t.switchToDark}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors duration-150 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Chat Viewport */}
        <main
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto scroll-smooth px-3 py-5 sm:px-6 sm:py-8"
        >
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center py-4">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-blue-600 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-blue-400">
                <Sparkles className="h-6 w-6" />
              </div>

              <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900 text-balance sm:text-3xl dark:text-white">
                {t.welcomeTitle}
              </h1>

              <p className="mt-2.5 max-w-lg text-center text-sm leading-relaxed text-slate-600 sm:text-[15px] dark:text-slate-400">
                {t.welcomeSubtitle}
              </p>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ActiveModeIcon className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {t.modes[mode].label}
                </span>
                <span aria-hidden="true">·</span>
                <span>{t.multilingualNote}</span>
              </div>

              <p className="mt-2 max-w-md text-center text-xs text-slate-500 dark:text-slate-400">
                {t.modes[mode].description}
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-6 pb-4">
              {activeConversation.messages.map((msg) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isStreaming={
                    isCurrentlyStreaming &&
                    msg.role === 'model' &&
                    msg.id === lastModelMsgId
                  }
                  isLastModelMessage={msg.id === lastModelMsgId}
                  onRegenerate={handleRegenerate}
                  t={t}
                />
              ))}
            </div>
          )}
        </main>

        {/* Composer + Mode Switcher + Footer Credit */}
        <Composer
          input={input}
          onInputChange={setInput}
          mode={mode}
          onModeChange={handleModeChange}
          isStreaming={isCurrentlyStreaming}
          onSubmit={sendMessage}
          onStop={handleStopStreaming}
          t={t}
        />
      </div>
    </div>
  );
}
