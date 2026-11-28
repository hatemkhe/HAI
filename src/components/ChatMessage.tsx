import { AlertCircle, Check, Copy, RefreshCw, Sparkles, User } from 'lucide-react';
import { useState } from 'react';
import type { TranslationBundle } from '../i18n/translations';
import type { ChatMessageItem } from '../types/chat';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChatMessageProps {
  message: ChatMessageItem;
  isStreaming?: boolean;
  isLastModelMessage?: boolean;
  onRegenerate?: () => void;
  t: TranslationBundle;
}

export function ChatMessage({
  message,
  isStreaming = false,
  isLastModelMessage = false,
  onRegenerate,
  t,
}: ChatMessageProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] sm:max-w-[78%] rounded-2xl bg-slate-900 px-4 py-3 text-white shadow-xs dark:bg-blue-600">
          <div className="mb-1 flex items-center justify-between gap-4 text-[11px] text-slate-300 dark:text-blue-100">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <User className="h-3 w-3" />
              {t.you}
            </span>
            <span className="tabular-nums opacity-80">{formattedTime}</span>
          </div>
          <p
            dir="auto"
            className="whitespace-pre-wrap text-[15px] leading-relaxed break-words"
          >
            {message.text}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex items-start gap-3 sm:gap-4">
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
          message.isError
            ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-400'
            : 'border-slate-200 bg-white text-blue-600 dark:border-slate-800 dark:bg-slate-900 dark:text-blue-400'
        }`}
      >
        {message.isError ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {t.assistant}
          </span>
          <span aria-hidden="true">·</span>
          <span>{t.modes[message.mode].shortLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formattedTime}</span>
        </div>

        {message.isError ? (
          <div className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
            <p dir="auto">{message.text}</p>
          </div>
        ) : message.text ? (
          <MarkdownRenderer
            content={message.text}
            copyLabel={t.copy}
            copiedLabel={t.copied}
          />
        ) : isStreaming ? (
          <div className="flex items-center gap-2 py-1 text-sm text-slate-500 dark:text-slate-400">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-blue-600 dark:bg-blue-400" />
            <span>{t.thinking}</span>
          </div>
        ) : null}

        {!isStreaming && message.text && (
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>{t.copy}</span>
                </>
              )}
            </button>

            {isLastModelMessage && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{t.regenerate}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
