import { ArrowUp, Bug, Code2, MessageCircle, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { TranslationBundle } from '../i18n/translations';
import type { ChatMode } from '../types/chat';

interface ComposerProps {
  input: string;
  onInputChange: (value: string) => void;
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
  isStreaming: boolean;
  onSubmit: () => void;
  onStop: () => void;
  t: TranslationBundle;
}

const MODE_ORDER: ChatMode[] = ['normal', 'debug', 'generate'];

function getModeIcon(mode: ChatMode) {
  if (mode === 'debug') return Bug;
  if (mode === 'generate') return Code2;
  return MessageCircle;
}

export function Composer({
  input,
  onInputChange,
  mode,
  onModeChange,
  isStreaming,
  onSubmit,
  onStop,
  t,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 180;
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && input.trim()) {
        onSubmit();
      }
    }
  };

  return (
    <div className="shrink-0 border-t border-slate-200/70 bg-neutral-50/95 px-3 pt-2.5 pb-3 backdrop-blur-md sm:px-6 sm:pt-3 sm:pb-4 dark:border-slate-800/80 dark:bg-[#0B0F17]/95">
      <div className="mx-auto max-w-3xl">
        {/* Mode Switcher Segmented Bar */}
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Assistant mode"
            className="inline-flex w-full sm:w-auto items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-slate-800 dark:bg-slate-900"
          >
            {MODE_ORDER.map((itemMode) => {
              const Icon = getModeIcon(itemMode);
              const active = mode === itemMode;
              return (
                <button
                  key={itemMode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onModeChange(itemMode)}
                  className={`flex min-h-[36px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-blue-600 dark:text-blue-400' : ''
                    }`}
                  />
                  <span>{t.modes[itemMode].label}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden md:inline-block text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
            {t.inputHint}
          </span>
        </div>

        {/* Input Box */}
        <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xs transition-colors focus-within:border-blue-500 dark:border-slate-800 dark:bg-slate-900 dark:focus-within:border-blue-500">
          <textarea
            ref={textareaRef}
            rows={1}
            dir="auto"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.modes[mode].placeholder}
            aria-label={t.modes[mode].placeholder}
            className="max-h-[180px] min-h-[44px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label={t.stop}
              title={t.stop}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white transition-colors hover:bg-slate-800 active:scale-[0.97] dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmit}
              disabled={!input.trim()}
              aria-label={t.send}
              title={t.send}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 active:scale-[0.97] dark:bg-blue-600 dark:hover:bg-blue-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-600"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Footer Credit */}
        <footer className="mt-2.5 flex items-center justify-center text-center">
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            {t.footerCredit}
          </p>
        </footer>
      </div>
    </div>
  );
}
