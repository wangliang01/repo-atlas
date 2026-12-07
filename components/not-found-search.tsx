"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFullSearchIndex } from "@/components/use-full-search-index";
import { searchGrouped, type SearchEntry, type SearchKind } from "@/lib/search";

const DEFAULT_GROUP_LIMIT = 4;

/** 404 页的内联检索：复用全站索引与匹配纯函数，输入即出结果，点击直达 */
export function NotFoundSearch({ entries }: { entries: readonly SearchEntry[] }) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Partial<Record<SearchKind, boolean>>>({});
  const router = useRouter();
  const activeEntries = useFullSearchIndex(entries, true);
  const groups = searchGrouped(activeEntries, query, 40);
  const total = groups.reduce((sum, group) => sum + group.entries.length, 0);

  return (
    <div className="mt-10 max-w-[var(--measure)] border-t border-line pt-5">
      <label htmlFor="not-found-search" className="text-micro text-muted">
        搜索
      </label>
      <input
        id="not-found-search"
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setExpanded({});
        }}
        placeholder="搜索项目名、技术栈、中文场景、笔记、榜单与测验"
        className="mt-2 w-full rounded-[4px] border border-line bg-surface px-3 py-2 text-small text-ink placeholder:text-muted focus:border-accent-ink focus:outline-none"
      />

      <p role="status" className="sr-only">
        {query.trim() ? `找到 ${total} 条结果` : ""}
      </p>

      {query.trim() && total === 0 ? (
        <p className="mt-3 text-small text-muted">没有匹配的条目，换个关键词试试。</p>
      ) : null}

      {groups.map((group) => {
        const isExpanded = Boolean(expanded[group.kind]);
        const visible = isExpanded ? group.entries : group.entries.slice(0, DEFAULT_GROUP_LIMIT);
        return (
          <div key={group.kind} className="mt-4">
            <p className="text-micro text-muted">
              {group.label} · {group.entries.length}
            </p>
            <ul className="mt-1">
              {visible.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => router.push(entry.href)}
                    className="block w-full rounded-[4px] px-2 py-1.5 text-left transition-colors duration-150 hover:bg-surface-2"
                  >
                    <span className="block text-small font-medium text-ink">{entry.title}</span>
                    {entry.meta ? (
                      <span className="block truncate text-micro text-accent-ink">{entry.meta}</span>
                    ) : null}
                    <span className="block truncate text-micro text-muted">{entry.subtitle}</span>
                  </button>
                </li>
              ))}
            </ul>
            {group.entries.length > DEFAULT_GROUP_LIMIT ? (
              <button
                type="button"
                onClick={() => setExpanded((prev) => ({ ...prev, [group.kind]: !prev[group.kind] }))}
                className="mt-1 px-2 text-micro text-accent-ink hover:underline"
              >
                {isExpanded ? `收起（只看前 ${DEFAULT_GROUP_LIMIT} 条）` : `展开全部 ${group.entries.length} 条`}
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
