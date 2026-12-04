import type { Metadata } from "next";
import { RankingBoardView } from "@/components/ranking-board-view";
import { RankingPageShell } from "@/components/ranking-page-shell";
import { RANK_BOARDS } from "@/lib/rankings";

const key = "databases";
const board = RANK_BOARDS.find((item) => item.key === key)!;

export const metadata: Metadata = {
  title: `${board.label}榜单 | Repo Atlas`,
  description: `${board.subtitle}，附来源与口径。`,
};

export default function DatabasesRankingPage() {
  return (
    <RankingPageShell activeKey={key}>
      <RankingBoardView board={board} />
    </RankingPageShell>
  );
}
