"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatStars } from "@/lib/format";
import {
  RECOMMENDATION_COUNT,
  sampleRecommendations,
  type RecommendationItem,
} from "@/lib/recommendations";

type RecommendedPicksProps = {
  /** 构建期从详情页与快照压好的精选摘要，服务端只序列化一次 */
  pool: RecommendationItem[];
  /** rail：右栏白卡；strip：窄屏降级到 feed 末尾 */
  variant: "rail" | "strip";
};

/**
 * 推荐项目卡：随机只在 useEffect 里发生。服务端与首次水合都渲染
 * 骨架，两端 HTML 一致，静态导出不会触发 hydration mismatch。
 * 骨架与真实条目同高，换出内容时不跳版。
 */
export function RecommendedPicks({ pool, variant }: RecommendedPicksProps) {
  const [items, setItems] = useState<RecommendationItem[] | null>(null);

  useEffect(() => {
    setItems(sampleRecommendations(pool, RECOMMENDATION_COUNT));
  }, [pool]);

  const shuffle = () => {
    setItems((current) => sampleRecommendations(pool, RECOMMENDATION_COUNT, { previous: current ?? [] }));
  };

  const body = (
    <>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-small font-semibold text-ink">推荐项目</p>
        <button
          type="button"
          onClick={shuffle}
          aria-label="换一批推荐项目"
          className="text-micro text-accent-ink transition-colors duration-150 hover:underline"
        >
          换一换
        </button>
      </div>

      <ul className="mt-2" aria-busy={items === null}>
        {items === null
          ? Array.from({ length: RECOMMENDATION_COUNT }, (_, index) => (
              <li
                key={index}
                aria-hidden
                className="border-b border-line py-2.5 last:border-b-0"
              >
                <div className="h-[21px] w-2/3 animate-pulse rounded-[2px] bg-surface-2" />
                <div className="mt-0.5 h-[18px] w-full animate-pulse rounded-[2px] bg-surface-2" />
              </li>
            ))
          : items.map((item) => (
              <li key={item.slug} className="border-b border-line last:border-b-0">
                <div className="relative py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    {/* 链接只包名字，after 铺满整行：整行可点，可访问名仍只有一个项目名 */}
                    <Link
                      href={`/picks/${item.slug}`}
                      className="min-w-0 flex-1 truncate text-small font-medium text-ink transition-colors duration-150 after:absolute after:inset-0 after:content-[''] hover:text-accent-ink"
                    >
                      {item.name}
                    </Link>
                    <span className="shrink-0 text-micro tabular-nums text-muted">
                      {item.stars === undefined ? "—" : `★ ${formatStars(item.stars)}`}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-micro text-muted">{item.summary}</p>
                </div>
              </li>
            ))}
      </ul>
    </>
  );

  if (variant === "strip") {
    return (
      <section aria-label="推荐项目" className="border-t border-line p-5">
        {body}
      </section>
    );
  }

  return (
    <section aria-label="推荐项目" className="panel p-4">
      {body}
    </section>
  );
}
