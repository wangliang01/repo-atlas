import { ProfileCard } from "@/components/profile-card";
import { RailList } from "@/components/rail-list";
import { ShellStrip, SiteShell } from "@/components/site-shell";
import { getSiteCounts } from "@/lib/content";
import { PROFILE } from "@/lib/profile";
import { RANK_BOARDS, type RankBoard } from "@/lib/rankings";
import type { ReactNode } from "react";

const RANK_PATHS: Record<RankBoard["key"], string> = {
  models: "/rankings/models",
  languages: "/rankings/languages",
  databases: "/rankings/databases",
};

export function RankingPageShell({ activeKey, children }: { activeKey: RankBoard["key"]; children: ReactNode }) {
  const { updatedAt } = getSiteCounts();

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
          right={<ProfileCard profile={PROFILE} updatedAt={updatedAt} variant="rail" />}
        >
          {children}
          <ShellStrip>
            <ProfileCard profile={PROFILE} updatedAt={updatedAt} variant="strip" />
          </ShellStrip>
        </SiteShell>
      </div>
    </div>
  );
}
