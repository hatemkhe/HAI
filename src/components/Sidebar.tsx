import {
  Check,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TranslationBundle } from '../i18n/translations';
import type { Conversation, UiLanguage } from '../types/chat';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onClearAll: () => void;
  t: TranslationBundle;
  uiLanguage: UiLanguage;
}

function getDateBucket(
  timestamp: number,
  t: TranslationBundle
): string {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 86_400_000;

  if (timestamp >= startOfToday) return t.today;
  if (timestamp >= startOfYesterday) return t.yesterday;
  return t.older;
}

export function Sidebar({
  isOpen,
  onClose,
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
  onRename,
  onClearAll,
  t,
  uiLanguage,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const filteredConversations = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!trimmed) return sorted;
    return sorted.filter(
      (c) =>
        c.title.toLowerCase().includes(trimmed) ||
        c.messages.some((m) => m.text.toLowerCase().includes(trimmed))
    );
  }, [conversations, query]);

  const grouped = useMemo(() => {
    const groups: { label: string; items: Conversation[] }[] = [];
    const map = new Map<string, Conversation[]>();

    for (const conv of filteredConversations) {
      const label = getDateBucket(conv.updatedAt, t);
      const list = map.get(label);
      if (list) {
        list.push(conv);
      } else {
        const next = [conv];
        map.set(label, next);
        groups.push({ label, items: next });
      }
    }
    return groups;
  }, [filteredConversations, t]);

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const commitRename = () => {
    if (editingId && editTitle.trim()) {
      onRename(editingId, editTitle.trim());
    }
    setEditingId(null);
    setEditTitle('');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-100/90 text-slate-900 dark:bg-[#0F1520] dark:text-slate-100">
      {/* Top sidebar action row */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3.5 dark:border-slate-800/80">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>{t.newChat}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.closeSidebar}
          className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 md:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Live Search */}
      <div className="px-3 pt-3 pb-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute start-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchChats}
            aria-label={t.searchChats}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white ps-9 pe-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute end-2 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        {conversations.length === 0 ? (
          <div className="px-2 py-8 text-center text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t.noSavedChats}
          </div>
        ) : grouped.length === 0 ? (
          <div className="px-2 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.noSearchResults}
          </div>
        ) : (
          <div className="space-y-5">
            {grouped.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-2 pb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {group.label}
                </div>
                {group.items.map((conv) => {
                  const isActive = conv.id === activeId;
                  const isEditing = editingId === conv.id;
                  const modeLabel = t.modes[conv.mode].shortLabel;

                  return (
                    <div
                      key={conv.id}
                      className={`group relative flex items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80 dark:bg-slate-800/90 dark:text-white dark:border-slate-700/70'
                          : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-slate-800/50 border border-transparent'
                      }`}
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename();
                          }}
                          className="flex flex-1 items-center gap-1.5"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            className="min-h-[34px] flex-1 rounded-lg border border-blue-500 bg-white px-2 text-sm text-slate-900 focus:outline-none dark:bg-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="submit"
                            aria-label={t.save}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-700"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(conv.id);
                              onClose();
                            }}
                            className="flex min-w-0 flex-1 items-start gap-2.5 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                          >
                            <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 dark:text-slate-500" />
                            <div className="min-w-0 flex-1">
                              <div
                                dir="auto"
                                className="truncate text-sm font-medium leading-snug"
                              >
                                {conv.title}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                                <span>{modeLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span>{t.messagesCount(conv.messages.length)}</span>
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                startRename(conv);
                              }}
                              aria-label={t.renameChat}
                              title={t.renameChat}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/80 hover:text-slate-800 dark:hover:bg-slate-700 dark:hover:text-slate-100"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDelete(conv.id);
                              }}
                              aria-label={t.deleteChat}
                              title={t.deleteChat}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom local storage info & clear action */}
      <div className="border-t border-slate-200/80 px-4 py-3 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate">{t.savedChats}</span>
          {conversations.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded-md px-2 py-1 font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap"
                >
                  {t.confirmClearAll}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-md px-2 py-1 font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  {t.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="rounded-md px-2 py-1 font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-red-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-red-400 whitespace-nowrap shrink-0"
              >
                {t.clearAll}
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent / collapsible sidebar */}
      <aside
        className={`hidden md:block shrink-0 overflow-hidden border-e border-slate-200/80 transition-[width] duration-200 dark:border-slate-800/80 ${
          isOpen ? 'w-[272px]' : 'w-0 border-e-0'
        }`}
      >
        <div className="h-full w-[272px]">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs transition-opacity"
          />
          <aside
            className={`relative z-10 h-full w-[84vw] max-w-[320px] shadow-2xl ${
              uiLanguage === 'ar' ? 'border-s' : 'border-e'
            } border-slate-200 dark:border-slate-800`}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
