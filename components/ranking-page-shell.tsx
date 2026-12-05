import Link from "next/link";
import { ProfileCard } from "@/components/profile-card";
import { RailList } from "@/components/rail-list";
import { RecommendedPicks } from "@/components/recommended-picks";
import { ShellStrip, SiteShell } from "@/components/site-shell";
import { getSiteCounts } from "@/lib/content";
import { PROFILE } from "@/lib/profile";
import { getRecommendationPool } from "@/lib/recommendation-pool";
import { RANK_BOARDS, type RankBoard } from "@/lib/rankings";
import type { ReactNode } from "react";

const RANK_PATHS: Record<RankBoard["key"], string> = {
  models: "/rankings/models",
  languages: "/rankings/languages",
  databases: "/rankings/databases",
};

export function RankingPageShell({ activeKey, children }: { activeKey: RankBoard["key"]; children: ReactNode }) {
  const { updatedAt } = getSiteCounts();
  const pool = getRecommendationPool();

  return (
    <div className="wrap py-4 md:py-5">
      <h1 className="sr-only">{RANK_BOARDS.find((board) => board.key === activeKey)?.label}榜单</h1>

      <div>
        <SiteShell
          left={
            <div className="hidden md:block">
              <RailList
                title="榜单"
                labelClassName="text-muted-weak"
                items={RANK_BOARDS.map((board) => ({
                  label: board.label,
                  href: RANK_PATHS[board.key],
                  pressed: board.key === activeKey,
                }))}
              />
            </div>
          }
          right={
            <div className="space-y-3">
              <ProfileCard profile={PROFILE} updatedAt={updatedAt} variant="rail" />
              <RecommendedPicks variant="rail" pool={pool} />
            </div>
          }
        >
          {/* md 以下左栏隐藏，这里补一条始终可见的三榜切换，手机不用翻菜单 */}
          <nav aria-label="切换榜单" className="border-b border-line px-5 py-2.5 md:hidden">
            <ul className="flex gap-1.5 overflow-x-auto">
              {RANK_BOARDS.map((board) => {
                const on = board.key === activeKey;
                return (
                  <li key={board.key} className="shrink-0">
                    <Link
                      href={RANK_PATHS[board.key]}
                      aria-current={on ? "page" : undefined}
                      className={`inline-block rounded-[2px] px-2.5 py-1 text-micro transition-colors duration-150 ${
                        on ? "bg-accent-soft font-medium text-accent-ink" : "text-ink/70 hover:bg-surface-2"
                      }`}
                    >
                      {board.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {children}
          <ShellStrip>
            <ProfileCard profile={PROFILE} updatedAt={updatedAt} variant="strip" />
            <RecommendedPicks variant="strip" pool={pool} />
          </ShellStrip>
        </SiteShell>
      </div>
    </div>
  );
}
