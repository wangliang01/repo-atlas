import type { Metadata } from "next";
import { RankView } from "@/components/rank-view";
import { getRankDbs, getRankLangs, getRankModels } from "@/lib/rank";

export const metadata: Metadata = {
  title: "榜单 | Repo Atlas",
  description: "模型、开发语言、数据库三个方向的一手源榜单，标注方法论与抓取日期。",
};

/** 榜单页：数据在构建期从 content/rank 读，同步由 scripts/sync-rank.mjs 负责 */
export default function RankPage() {
  return <RankView models={getRankModels()} langs={getRankLangs()} dbs={getRankDbs()} />;
}
