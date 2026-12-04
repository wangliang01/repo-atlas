import type { RankBoard, RankItem } from "@/lib/rankings";

const NAME_COLUMN = {
  models: "模型",
  languages: "语言",
  databases: "数据库",
} as const;

const MEDAL_CLASSES = ["rank-medal-1", "rank-medal-2", "rank-medal-3"] as const;

function compactVotes(votes: number) {
  return votes >= 1000 ? `${(votes / 1000).toFixed(1)}k` : String(votes);
}

function Score({ item, integer }: { item: RankItem; integer: boolean }) {
  const decimals = integer || Number.isInteger(item.score) ? 0 : 2;
  return (
    <span className="tabular-nums">
      {item.score.toFixed(decimals)}
      {item.scoreSuffix ?? ""}
    </span>
  );
}

function RelativeBar({ item, minScore, maxScore, integer }: { item: RankItem; minScore: number; maxScore: number; integer: boolean }) {
  const range = maxScore - minScore;
  const normalized = range > 0 ? (item.score - minScore) / range : 1;
  const width = Math.max(8, Math.min(100, normalized * 100));
  const leadRatio = maxScore > 0 ? (item.score / maxScore) * 100 : 0;

  return (
    <div className="w-full">
      <div aria-hidden="true" className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent" style={{ width: `${width}%` }} />
      </div>
      <p className="mt-1 flex items-baseline justify-end gap-2 whitespace-nowrap text-micro text-muted tabular-nums">
        <Score item={item} integer={integer} />
        <span className="hidden sm:inline">占榜首 {leadRatio.toFixed(1)}%</span>
      </p>
    </div>
  );
}

function Gap({ index, items, suffix }: { index: number; items: readonly RankItem[]; suffix: string }) {
  if (index === 0) {
    return (
      <span aria-label="榜首" className="inline-flex size-5 items-center justify-center text-[#b45309]">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" />
          <path d="M7 6H4v1a3 3 0 0 0 3 3" />
          <path d="M17 6h3v1a3 3 0 0 1-3 3" />
        </svg>
      </span>
    );
  }
  const gap = items[0].score - items[index].score;
  const className = index <= 2 ? "text-[#b45309]" : "text-muted";
  return <span className={`tabular-nums ${className}`}>−{gap.toFixed(2)}{suffix}</span>;
}

export function RankingTable({ board }: { board: RankBoard }) {
  const maxScore = board.items[0].score;
  const minScore = board.items[board.items.length - 1].score;
  const integerScore = board.key === "models";
  const hasVotes = board.items.some((item) => item.votes !== undefined);
  const scoreSuffix = board.items[0].scoreSuffix ?? "";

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

      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] table-fixed border-collapse text-left">
          <colgroup>
            <col className="w-16 sm:w-20" />
            <col />
            <col className={hasVotes ? "w-[72px] sm:w-[88px]" : "hidden"} />
            <col className="w-[112px] sm:w-[190px] md:w-[208px]" />
            <col className="hidden w-[96px] md:table-column" />
          </colgroup>
          <thead>
            <tr className="bg-surface-2 text-micro text-muted-weak">
              <th scope="col" className="whitespace-nowrap px-2 py-3 text-center font-normal sm:px-3 md:px-4 md:text-left">名次</th>
              <th scope="col" className="px-2 py-3 font-normal sm:px-4">{NAME_COLUMN[board.key]}</th>
              {hasVotes ? <th scope="col" className="px-2 py-3 text-right font-normal sm:px-3">票数</th> : null}
              <th scope="col" className="px-3 py-3 text-right font-normal sm:px-4 md:px-5">
                <span className="hidden sm:inline">相对区间 / 分数</span>
                <span className="sm:hidden">分数</span>
              </th>
              <th scope="col" className="hidden px-5 py-3 text-right font-normal md:table-cell">差距</th>
            </tr>
          </thead>
          <tbody>
            {board.items.map((item, index) => (
              <tr key={item.name} className="border-t border-line">
                <td className="whitespace-nowrap px-2 py-4 align-middle text-center sm:px-3 md:px-4 md:text-left">
                  {index < 3 ? (
                    <span className="inline-flex items-center gap-1.5 text-small text-ink">
                      <span aria-hidden className={`size-1.5 rounded-full ${MEDAL_CLASSES[index]}`} />
                      <span className="tabular-nums">{String(item.rank).padStart(2, "0")}</span>
                    </span>
                  ) : (
                    <span className="text-small text-muted tabular-nums">{String(item.rank).padStart(2, "0")}</span>
                  )}
                </td>
                <td className="px-2 py-4 align-middle sm:px-4">
                  <div className="flex min-w-0 items-center gap-2">
                    {item.logo ? (
                      // 本地 SVG 品牌图标用原生 img：next/image 的 SVG 优化在这里会把图标渲染成破图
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
                      {item.vendor ? (
                        <p className="mt-0.5 text-micro text-muted-weak">
                          {item.vendor}
                        </p>
                      ) : null}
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
                    <RelativeBar item={item} minScore={minScore} maxScore={maxScore} integer={integerScore} />
                  </div>
                </td>
                <td className="hidden px-5 py-4 text-right text-small text-muted md:table-cell">
                  <Gap index={index} items={board.items} suffix={scoreSuffix} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {board.source.note ? (
        <footer className="border-t border-line px-5 py-3 text-micro text-muted">
          {board.source.note}
        </footer>
      ) : null}
    </section>
  );
}
