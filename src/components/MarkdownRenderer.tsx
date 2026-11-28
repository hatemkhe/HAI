import { Check, Copy } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
  copyLabel: string;
  copiedLabel: string;
}

function CodeBlock({
  language,
  code,
  copyLabel,
  copiedLabel,
}: {
  language: string;
  code: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      dir="ltr"
      className="my-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-slate-100 dark:border-slate-800"
    >
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3.5 py-2 text-xs text-slate-400">
        <span className="font-mono font-medium lowercase select-none">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex min-h-[28px] items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{copyLabel}</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-[13px] leading-relaxed">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  copyLabel,
  copiedLabel,
}: MarkdownRendererProps) {
  return (
    <div className="space-y-3 text-[15px] leading-[1.7] text-slate-800 dark:text-slate-200 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }: { children?: ReactNode }) => (
            <p dir="auto" className="leading-[1.7]">
              {children}
            </p>
          ),
          h1: ({ children }: { children?: ReactNode }) => (
            <h1 dir="auto" className="mt-4 mb-2 text-xl font-bold text-slate-900 dark:text-white">
              {children}
            </h1>
          ),
          h2: ({ children }: { children?: ReactNode }) => (
            <h2 dir="auto" className="mt-4 mb-2 text-lg font-semibold text-slate-900 dark:text-white">
              {children}
            </h2>
          ),
          h3: ({ children }: { children?: ReactNode }) => (
            <h3 dir="auto" className="mt-3 mb-1.5 text-base font-semibold text-slate-900 dark:text-white">
              {children}
            </h3>
          ),
          ul: ({ children }: { children?: ReactNode }) => (
            <ul dir="auto" className="list-disc space-y-1.5 ps-5">
              {children}
            </ul>
          ),
          ol: ({ children }: { children?: ReactNode }) => (
            <ol dir="auto" className="list-decimal space-y-1.5 ps-5">
              {children}
            </ol>
          ),
          li: ({ children }: { children?: ReactNode }) => (
            <li dir="auto" className="leading-[1.65]">
              {children}
            </li>
          ),
          blockquote: ({ children }: { children?: ReactNode }) => (
            <blockquote
              dir="auto"
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300"
            >
              {children}
            </blockquote>
          ),
          a: ({ href, children }: { href?: string; children?: ReactNode }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-600 underline decoration-blue-600/30 underline-offset-2 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              {children}
            </a>
          ),
          table: ({ children }: { children?: ReactNode }) => (
            <div className="my-3 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full border-collapse text-start text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }: { children?: ReactNode }) => (
            <thead className="border-b border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900">
              {children}
            </thead>
          ),
          th: ({ children }: { children?: ReactNode }) => (
            <th className="px-3 py-2 text-start font-semibold text-slate-900 dark:text-slate-100">
              {children}
            </th>
          ),
          td: ({ children }: { children?: ReactNode }) => (
            <td className="border-t border-slate-200/80 px-3 py-2 text-slate-700 dark:border-slate-800/80 dark:text-slate-300">
              {children}
            </td>
          ),
          hr: () => (
            <hr className="my-4 border-slate-200 dark:border-slate-800" />
          ),
          pre: ({ children }: { children?: ReactNode }) => <>{children}</>,
          code: ({
            className,
            children,
          }: {
            className?: string;
            children?: ReactNode;
          }) => {
            const match = /language-([\w+-]+)/.exec(className || '');
            const textContent = String(children ?? '').replace(/\n$/, '');
            const isBlock = Boolean(match) || textContent.includes('\n');

            if (isBlock) {
              return (
                <CodeBlock
                  language={match ? match[1] : ''}
                  code={textContent}
                  copyLabel={copyLabel}
                  copiedLabel={copiedLabel}
                />
              );
            }

            return (
              <code
                dir="ltr"
                className="inline-block rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-slate-800 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200"
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
