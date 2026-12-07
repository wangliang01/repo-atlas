"use client";

import { useEffect, useState } from "react";
import type { SearchEntry } from "@/lib/search";

// 全站搜索完整索引只通过静态 JSON 拉取一次并缓存在内存中，避免把百万字节正文塞进 139 张页面 HTML
let cachedEntries: readonly SearchEntry[] | null = null;
let inflight: Promise<readonly SearchEntry[]> | null = null;

function loadFullSearchIndex(): Promise<readonly SearchEntry[]> {
  if (cachedEntries) return Promise.resolve(cachedEntries);
  if (!inflight) {
    inflight = fetch("/search-index.json")
      .then((res) => (res.ok ? (res.json() as Promise<SearchEntry[]>) : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        cachedEntries = data;
        return data;
      })
      .catch(() => {
        inflight = null;
        return [];
      });
  }
  return inflight;
}

export function prefetchFullSearchIndex(): void {
  if (typeof window === "undefined" || cachedEntries) return;
  void loadFullSearchIndex();
}

export function useFullSearchIndex(fallbackEntries: readonly SearchEntry[], enabled: boolean): readonly SearchEntry[] {
  const [fullEntries, setFullEntries] = useState<readonly SearchEntry[] | null>(cachedEntries);

  useEffect(() => {
    if (!enabled || fullEntries) return;
    let cancelled = false;
    void loadFullSearchIndex().then((data) => {
      if (!cancelled && data.length > 0) setFullEntries(data);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, fullEntries]);

  return fullEntries ?? fallbackEntries;
}
