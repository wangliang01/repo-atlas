"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { groupSearchResults, search, type SearchEntry } from "@/lib/search";

/** 404 页的内联检索：复用全站索引与匹配纯函数，输入即出结果，点击直达 */
export function NotFoundSearch({ entries }: { entries: readonly SearchEntry[] }) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const groups = groupSearchResults(search(entries, query, 12));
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
        onChange={(event) => setQuery(event.target.value)}
        placeholder="搜索精选项目、笔记、榜单与测验"
        className="mt-2 w-full rounded-[4px] border border-line bg-surface px-3 py-2 text-small text-ink placeholder:text-muted focus:border-accent-ink focus:outline-none"
      />

      <p role="status" className="sr-only">
        {query.trim() ? `找到 ${total} 条结果` : ""}
      </p>

      {query.trim() && total === 0 ? (
        <p className="mt-3 text-small text-muted">没有匹配的条目，换个关键词试试。</p>
      ) : null}

      {groups.map((group) => (
        <div key={group.kind} className="mt-4">
          <p className="text-micro text-muted">{group.label}</p>
          <ul className="mt-1">
            {group.entries.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => router.push(entry.href)}
                  className="block w-full rounded-[4px] px-2 py-1.5 text-left transition-colors duration-150 hover:bg-surface-2"
                >
                  <span className="block text-small font-medium text-ink">{entry.title}</span>
                  <span className="block truncate text-micro text-muted">{entry.subtitle}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
