"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { groupSearchResults, search, type SearchEntry } from "@/lib/search";

/**
 * 顶栏搜索：触发器 + 居中模态框。
 * 索引由服务端构建后作为 props 传入，这里只做匹配与交互，不碰 fs。
 */
export function SiteSearch({ entries }: { entries: readonly SearchEntry[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const listId = useId();

  const groups = open ? groupSearchResults(search(entries, query, 24)) : [];
  const flat = groups.flatMap((group) => group.entries);

  function close() {
    setOpen(false);
    // 关闭后把焦点还给触发器，键盘用户不会掉到页面顶部
    triggerRef.current?.focus();
  }

  // 全局快捷键只在客户端挂载后生效，SSR 阶段没有监听，不会水合错位
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => {
          if (!value) {
            setQuery("");
            setActive(0);
          }
          return !value;
        });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // 结果变了以后把高亮拉回第一条，避免停在已经不存在的行号上
  useEffect(() => {
    setActive(0);
  }, [query]);

  function go(entry: SearchEntry | undefined) {
    if (!entry) return;
    setOpen(false);
    router.push(entry.href);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (flat.length === 0 ? 0 : (index + 1) % flat.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (flat.length === 0 ? 0 : (index - 1 + flat.length) % flat.length));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(flat[active]);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setQuery("");
          setActive(0);
          setOpen(true);
        }}
        aria-label="全站搜索"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="flex h-8 items-center gap-1.5 rounded-[4px] px-2 text-ink/70 transition-colors duration-150 hover:bg-surface-2 hover:text-ink"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          width="15"
          height="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" />
        </svg>
        <span className="hidden text-small sm:inline">搜索</span>
        <kbd className="hidden font-mono text-micro text-muted sm:inline">⌘K</kbd>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-[rgb(0_0_0_/_0.45)] px-4 pt-[12vh]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="全站搜索"
            className="w-full max-w-[560px] overflow-hidden rounded-[4px] border border-line bg-surface shadow-[0_12px_32px_rgb(0_0_0_/_0.18)]"
          >
            <input
              ref={inputRef}
              type="search"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={flat.length > 0 ? `${listId}-opt-${active}` : undefined}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onInputKeyDown}
              placeholder="搜索精选项目、笔记、榜单与测验"
              className="w-full border-b border-line bg-surface px-4 py-3 text-body text-ink placeholder:text-muted focus:outline-none"
            />

            <p role="status" className="sr-only">
              {query.trim() ? `找到 ${flat.length} 条结果` : ""}
            </p>

            <div id={listId} role="listbox" aria-label="搜索结果" className="max-h-[56vh] overflow-y-auto py-1">
              {!query.trim() ? (
                <p className="px-4 py-6 text-small text-muted">
                  输入关键词，检索精选项目、笔记、榜单与测验题。
                </p>
              ) : flat.length === 0 ? (
                <p className="px-4 py-6 text-small text-muted">没有匹配的条目，换个关键词试试。</p>
              ) : (
                groups.map((group) => (
                  <div key={group.kind} role="group" aria-label={group.label}>
                    {/* 分组名已挂在 group 的 aria-label 上，可见标题对读屏去重 */}
                    <p aria-hidden="true" className="px-4 pb-1 pt-2 text-micro text-muted">
                      {group.label}
                    </p>
                    {group.entries.map((entry) => {
                      const index = flat.indexOf(entry);
                      const selected = index === active;
                      return (
                        <div
                          key={entry.id}
                          id={`${listId}-opt-${index}`}
                          role="option"
                          aria-selected={selected}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => go(entry)}
                          className={`cursor-pointer px-4 py-2 ${selected ? "bg-accent-soft" : ""}`}
                        >
                          <span className="block text-small font-medium text-ink">{entry.title}</span>
                          <span className="block truncate text-micro text-muted">{entry.subtitle}</span>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center gap-3 border-t border-line px-4 py-2 text-micro text-muted">
              <span>
                <kbd className="font-mono">↑</kbd> <kbd className="font-mono">↓</kbd> 选择
              </span>
              <span>
                <kbd className="font-mono">↵</kbd> 打开
              </span>
              <span>
                <kbd className="font-mono">Esc</kbd> 关闭
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
