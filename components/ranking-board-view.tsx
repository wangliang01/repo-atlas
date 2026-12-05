"use client";

import { useMemo, useState } from "react";
import { RankingPodium } from "@/components/ranking-podium";
import type { RankBoard, RankItem } from "@/lib/rankings";
import {
  compareRankItems,
  COMPARE_LIMIT,
  filterByVendor,
  formatCount,
  formatRankScore,
  listVendors,
  scoreBarPercent,
  sortRankItems,
  toggleCompareSelection,
  type RankSort,
} from "@/lib/ranking-view";

const NAME_COLUMN = {
  models: "模型",
  languages: "语言",
  databases: "数据库",
} as const;

const MEDAL_CLASSES = ["rank-medal-1", "rank-medal-2", "rank-medal-3"] as const;

const TOGGLE_BASE =
  "rounded-[2px] px-2.5 py-1 text-micro transition-colors duration-150";

function compactVotes(votes: number) {
  return votes >= 1000 ? `${(votes / 1000).toFixed(1)}k` : String(votes);
}

function Score({ item, integer }: { item: RankItem; integer: boolean }) {
  return (
    <span className="tabular-nums">
      {formatRankScore(item.score, integer)}
      {item.scoreSuffix ?? ""}
    </span>
  );
}

function ScoreBar({ item, maxScore }: { item: RankItem; maxScore: number }) {
  return (
    <div aria-hidden="true" className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-line">
      <div
        className="h-full rounded-full bg-accent"
        style={{ width: `${scoreBarPercent(item.score, maxScore)}%` }}
      />
    </div>
  );
}

type ComparePanelProps = {
  a: RankItem;
  b: RankItem;
  integer: boolean;
  onClear: () => void;
};

function ComparePanel({ a, b, integer, onClear }: ComparePanelProps) {
  const diff = compareRankItems(a, b);
  const leaderName = (leader: "a" | "b" | "tie") =>
    leader === "tie" ? "持平" : leader === "a" ? a.name : b.name;
  const suffix = a.scoreSuffix ?? "";

  const sides = [
    { item: a, key: "a" as const },
    { item: b, key: "b" as const },
  ];

  return (
    <section aria-label="双项对比" className="border-b border-line bg-surface-2 px-5 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-small font-semibold text-ink">双项对比</p>
        <button
          type="button"
          onClick={onClear}
          className="text-micro text-accent-ink hover:underline"
        >
          清空
        </button>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        {sides.map(({ item, key }) => (
          <div key={key} className="min-w-0 rounded-[4px] bg-surface px-3 py-2">
            <div className="flex min-w-0 items-center gap-1.5">
              {item.logo ? (
                // 本地 SVG 品牌图标走原生 img，next/image 的优化端点对 SVG 不适用
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.logo} alt="" width={16} height={16} className="size-4 shrink-0 object-contain" />
              ) : null}
              <p className="truncate text-micro font-medium text-ink">{item.name}</p>
            </div>
            <p className="mt-1 text-small tabular-nums text-ink">
              #{item.rank} · {formatRankScore(item.score, integer)}
              {suffix}
            </p>
            {item.votes === undefined ? null : (
              <p className="text-micro tabular-nums text-muted">票数 {formatCount(item.votes)}</p>
            )}
          </div>
        ))}
      </div>

      <dl className="mt-2 grid grid-cols-3 gap-2 text-micro">
        <div className="min-w-0">
          <dt className="text-muted">分数差</dt>
          <dd className="truncate tabular-nums text-ink">
            {formatRankScore(diff.scoreDiff, integer)}
            {suffix} · {leaderName(diff.scoreLeader)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted">排名差</dt>
          <dd className="truncate tabular-nums text-ink">
            {diff.rankDiff} 位 · {diff.rankDiff === 0 ? "持平" : a.rank < b.rank ? a.name : b.name}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted">票数差</dt>
          <dd className="truncate tabular-nums text-ink">
            {diff.votesDiff === undefined ? "—" : `${formatCount(diff.votesDiff)} · ${leaderName(diff.votesLeader!)}`}
          </dd>
        </div>
      </dl>
    </section>
  );
}

type RankingBoardViewProps = {
  board: RankBoard;
};

export function RankingBoardView({ board }: RankingBoardViewProps) {
  const [vendor, setVendor] = useState<string | null>(null);
  const [sort, setSort] = useState<RankSort>("score");
  const [selected, setSelected] = useState<string[]>([]);

  const vendors = useMemo(() => listVendors(board.items), [board.items]);
  const hasVotes = useMemo(() => board.items.some((item) => item.votes !== undefined), [board.items]);
  const maxScore = useMemo(() => Math.max(...board.items.map((item) => item.score)), [board.items]);
  const integer = board.key === "models";

  const rows = useMemo(
    () => sortRankItems(filterByVendor(board.items, vendor), sort),
    [board.items, vendor, sort],
  );

  const selectedItems = selected
    .map((name) => board.items.find((item) => item.name === name))
    .filter((item): item is RankItem => item !== undefined);
  const [first, second] = selectedItems;

  const toggle = (name: string) => setSelected((current) => toggleCompareSelection(current, name));

  return (
    <section aria-label={`${board.label}榜单`}>
      <header className="border-b border-line px-5 py-4">
        <h2 className="text-h2 text-ink">{board.label}榜单</h2>
        <p className="mt-1 text-micro text-muted">
          <span className="tabular-nums">{board.source.capturedAt}</span>
          <span> · {board.source.metric} · </span>
          <a
            href={board.source.url}
            target="_blank"
            rel="noreferrer"
            className="text-accent-ink hover:underline"
          >
            {board.source.name}
          </a>
          <span> · {board.source.official ? "官方榜单" : "非官方整理"}</span>
        </p>
      </header>

      <p className="border-b border-line px-5 py-3 text-small text-muted">{board.subtitle}</p>

      <RankingPodium board={board} />

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-3">
        {vendors.length > 0 ? (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="text-micro text-muted">厂商</span>
            <button
              type="button"
              aria-pressed={vendor === null}
              onClick={() => setVendor(null)}
              className={`${TOGGLE_BASE} ${vendor === null ? "bg-accent-soft font-medium text-accent-ink" : "text-ink/70 hover:bg-surface-2"}`}
            >
              全部
            </button>
            {vendors.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={vendor === name}
                onClick={() => setVendor(vendor === name ? null : name)}
                className={`${TOGGLE_BASE} ${vendor === name ? "bg-accent-soft font-medium text-accent-ink" : "text-ink/70 hover:bg-surface-2"}`}
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}

        <div className="flex items-center gap-1.5">
          <span className="text-micro text-muted">排序</span>
          <button
            type="button"
            aria-pressed={sort === "score"}
            onClick={() => setSort("score")}
            className={`${TOGGLE_BASE} ${sort === "score" ? "bg-accent-soft font-medium text-accent-ink" : "text-ink/70 hover:bg-surface-2"}`}
          >
            分数
          </button>
          {hasVotes ? (
            <button
              type="button"
              aria-pressed={sort === "votes"}
              onClick={() => setSort("votes")}
              className={`${TOGGLE_BASE} ${sort === "votes" ? "bg-accent-soft font-medium text-accent-ink" : "text-ink/70 hover:bg-surface-2"}`}
            >
              票数
            </button>
          ) : null}
        </div>

        <p className="ml-auto text-micro tabular-nums text-muted">
          {vendor === null ? `共 ${rows.length} 项` : `${vendor} · ${rows.length} 项`}
          <span className="ml-2">已选 {selected.length}/{COMPARE_LIMIT}</span>
        </p>
      </div>

      {first && second ? (
        <ComparePanel a={first} b={second} integer={integer} onClear={() => setSelected([])} />
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] table-fixed border-collapse text-left">
          <colgroup>
            <col className="w-14 sm:w-20" />
            <col />
            <col className={hasVotes ? "w-[72px] sm:w-[88px]" : "hidden"} />
            <col className="w-[112px] sm:w-[190px] md:w-[208px]" />
            <col className="w-12 sm:w-16" />
          </colgroup>
          <thead>
            <tr className="bg-surface-2 text-micro text-muted-weak">
              <th scope="col" className="whitespace-nowrap px-2 py-3 text-center font-normal sm:px-3 md:px-4 md:text-left">名次</th>
              <th scope="col" className="px-2 py-3 font-normal sm:px-4">{NAME_COLUMN[board.key]}</th>
              {hasVotes ? <th scope="col" className="px-2 py-3 text-right font-normal sm:px-3">票数</th> : null}
              <th scope="col" className="px-3 py-3 text-right font-normal sm:px-4 md:px-5">分数</th>
              <th scope="col" className="px-1 py-3 text-center font-normal sm:px-2">
                <span aria-hidden="true">对比</span>
                <span className="sr-only">选择对比</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => {
              const on = selected.includes(item.name);
              return (
                <tr key={item.name} className={`border-t border-line ${on ? "bg-accent-soft/40" : ""}`}>
                  <td className="whitespace-nowrap px-2 py-4 align-middle text-center sm:px-3 md:px-4 md:text-left">
                    {item.rank <= 3 ? (
                      <span className="inline-flex items-center gap-1.5 text-small text-ink">
                        <span aria-hidden className={`size-1.5 rounded-full ${MEDAL_CLASSES[item.rank - 1]}`} />
                        <span className="tabular-nums">{String(item.rank).padStart(2, "0")}</span>
                      </span>
                    ) : (
                      <span className="text-small text-muted tabular-nums">{String(item.rank).padStart(2, "0")}</span>
                    )}
                  </td>
                  <td className="px-2 py-4 align-middle sm:px-4">
                    <div className="flex min-w-0 items-center gap-2">
                      {item.logo ? (
                        // 本地 SVG 品牌图标走原生 img，next/image 的优化端点对 SVG 不适用
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.logo}
                          alt=""
                          width={20}
                          height={20}
                          className="size-5 shrink-0 object-contain"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="text-small leading-snug text-ink">{item.name}</p>
                        {item.vendor ? <p className="mt-0.5 text-micro text-muted-weak">{item.vendor}</p> : null}
                      </div>
                    </div>
                  </td>
                  {hasVotes ? (
                    <td className="px-2 py-4 text-right text-small text-muted tabular-nums sm:px-3">
                      {item.votes === undefined ? "—" : compactVotes(item.votes)}
                    </td>
                  ) : null}
                  <td className="px-3 py-4 align-top sm:px-4 md:px-5">
                    <div className="ml-auto max-w-[104px] sm:max-w-[182px] md:max-w-[200px]">
                      <p className="flex items-baseline justify-end text-small text-ink">
                        <Score item={item} integer={integer} />
                      </p>
                      <ScoreBar item={item} maxScore={maxScore} />
                    </div>
                  </td>
                  <td className="px-1 py-4 text-center align-middle sm:px-2">
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${on ? "取消对比" : "加入对比"}：${item.name}`}
                      onClick={() => toggle(item.name)}
                      className={`inline-flex size-7 items-center justify-center rounded-[2px] border text-micro transition-colors duration-150 ${
                        on
                          ? "border-accent bg-accent-fill text-white"
                          : "border-line text-muted hover:border-accent hover:text-accent-ink"
                      }`}
                    >
                      {on ? "✓" : "+"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {rows.length === 0 ? (
        <p className="border-t border-line px-5 py-6 text-small text-muted">这个厂商下没有条目。</p>
      ) : null}

      {board.source.note ? (
        <footer className="border-t border-line px-5 py-3 text-micro text-muted">
          {board.source.note}
        </footer>
      ) : null}
    </section>
  );
}
