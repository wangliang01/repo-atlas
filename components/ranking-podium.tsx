import type { RankBoard } from "@/lib/rankings";
import { formatCount, formatRankScore, getRankingStats } from "@/lib/ranking-view";

const PODIUM_CLASSES = ["rank-podium-1", "rank-podium-2", "rank-podium-3"] as const;
const PODIUM_LABELS = ["冠军", "亚军", "季军"] as const;
// md 以上把冠军放中间（2-1-3），窄屏仍按名次从左到右读
const PODIUM_ORDER = ["order-1 md:order-2", "order-2 md:order-1", "order-3"] as const;

/** 榜单顶部的三甲领奖台与关键指标概览，纯展示，不参与客户端交互 */
export function RankingPodium({ board }: { board: RankBoard }) {
  const stats = getRankingStats(board);
  const integer = board.key === "models";
  const suffix = board.items[0]?.scoreSuffix ?? "";

  return (
    <section aria-label={`${board.label}前三名`} className="border-b border-line px-5 py-4">
      <ol className="grid grid-cols-3 gap-2 md:gap-3">
        {board.items.slice(0, 3).map((item, index) => (
          <li
            key={item.name}
            className={`${PODIUM_CLASSES[index]} ${PODIUM_ORDER[index]} rounded-[4px] bg-surface-2 px-3 pb-3 pt-2.5 md:pb-4 ${
              index === 0 ? "md:-mt-2 md:pt-4" : "md:mt-2"
            }`}
          >
            <p className="text-micro text-muted">{PODIUM_LABELS[index]}</p>
            <div className="mt-2 flex min-w-0 items-center gap-2">
              {item.logo ? (
                // 本地 SVG 品牌图标走原生 img，next/image 的优化端点对 SVG 不适用
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.logo}
                  alt=""
                  width={24}
                  height={24}
                  className="size-6 shrink-0 object-contain"
                />
              ) : null}
              <p className="line-clamp-2 text-small font-medium leading-snug text-ink">{item.name}</p>
            </div>
            <p className="mt-2 text-h2 font-semibold tabular-nums text-ink">
              {formatRankScore(item.score, integer)}
              <span className="text-small font-normal text-muted">{suffix}</span>
            </p>
            {item.vendor ? <p className="text-micro text-muted-weak">{item.vendor}</p> : null}
          </li>
        ))}
      </ol>

      <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-[4px] border border-line bg-line sm:grid-cols-4">
        <div className="min-w-0 bg-surface px-3 py-2.5">
          <dt className="text-micro text-muted">榜首</dt>
          <dd className="mt-0.5 truncate text-small font-medium text-ink">{stats.champion.name}</dd>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-micro text-muted">区间极差</dt>
          <dd className="mt-0.5 text-small font-medium tabular-nums text-ink">
            {formatRankScore(stats.range, false)}
            {suffix}
          </dd>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-micro text-muted">样本总量</dt>
          <dd className="mt-0.5 text-small font-medium tabular-nums text-ink">{stats.total} 项</dd>
        </div>
        <div className="bg-surface px-3 py-2.5">
          <dt className="text-micro text-muted">{stats.totalVotes === undefined ? "指标" : "总票数"}</dt>
          <dd className="mt-0.5 text-small font-medium tabular-nums text-ink">
            {stats.totalVotes === undefined ? board.source.metric : formatCount(stats.totalVotes)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
