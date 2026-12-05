"use client";

import { useState } from "react";
import { RailList } from "@/components/rail-list";
import { SiteShell } from "@/components/site-shell";
import { formatDate } from "@/lib/date";
import { changeTone, DB_CATEGORIES, filterDbsByCategory } from "@/lib/rank-shared";
import type { RankDbs, RankLangs, RankModels } from "@/lib/rank-shared";

type Tab = "models" | "langs" | "dbs";

const TABS: { key: Tab; label: string }[] = [
  { key: "models", label: "模型" },
  { key: "langs", label: "开发语言" },
  { key: "dbs", label: "数据库" },
];

const TH = "px-3 py-2 text-left text-micro font-medium text-muted";
const TD = "px-3 py-2 text-small text-ink";

function Change({ value }: { value: string | null }) {
  const tone = changeTone(value);
  if (!tone) return <span className="text-muted">—</span>;
  return (
    <span className={`tabular-nums ${tone.up ? "text-accent-ink" : "text-muted"}`}>
      {tone.up ? "▲" : "▼"} {tone.text}
    </span>
  );
}

function SourceNote({ source, fetchedAt, note }: { source: string; fetchedAt: Date; note: string }) {
  return (
    <p className="border-b border-line px-5 py-3 text-micro leading-5 text-muted">
      {note}数据来自{" "}
      <a href={source} rel="noopener" target="_blank" className="text-accent-ink hover:underline">
        一手源
      </a>
      ，{formatDate(fetchedAt)} 抓取；本站只搬运与排版，不修改数值。
    </p>
  );
}

function ModelsTable({ data }: { data: RankModels }) {
  return (
    <>
      <SourceNote
        source={data.source}
        fetchedAt={new Date(data.fetchedAt)}
        note="智能指数是基准跑分（Artificial Analysis 自有测试集），不是用户投票；同一模型的不同推理档位分行列出。"
      />
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-line">
            <th className={TH}>#</th>
            <th className={TH}>模型</th>
            <th className={TH}>厂商</th>
            <th className={`${TH} text-right`}>智能指数</th>
            <th className={`${TH} text-right`}>上下文</th>
            <th className={TH}>权重</th>
          </tr>
        </thead>
        <tbody>
          {data.list.slice(0, 30).map((model, index) => (
            <tr key={model.name} className="border-b border-line last:border-b-0">
              <td className={`${TD} tabular-nums text-muted`}>{index + 1}</td>
              <td className={`${TD} font-medium`}>{model.name}</td>
              <td className={`${TD} text-muted`}>{model.creator}</td>
              <td className={`${TD} text-right tabular-nums`}>{model.intelligenceIndex.toFixed(1)}</td>
              <td className={`${TD} text-right tabular-nums text-muted`}>
                {model.contextWindowTokens ? `${Math.round(model.contextWindowTokens / 1000)}k` : "—"}
              </td>
              <td className={`${TD} text-muted`}>{model.openWeights ? "开放" : "闭源"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function LangsTable({ data }: { data: RankLangs }) {
  return (
    <>
      <SourceNote
        source={data.source}
        fetchedAt={new Date(data.fetchedAt)}
        note="TIOBE 指数按搜索引擎提及度估算份额，衡量的是讨论热度，不是代码量或使用人数。"
      />
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-line">
            <th className={TH}>#</th>
            <th className={TH}>语言</th>
            <th className={`${TH} text-right`}>份额</th>
            <th className={`${TH} text-right`}>同比</th>
            <th className={`${TH} text-right`}>去年同月</th>
          </tr>
        </thead>
        <tbody>
          {data.list.map((lang) => (
            <tr key={lang.name} className="border-b border-line last:border-b-0">
              <td className={`${TD} tabular-nums text-muted`}>{lang.rank}</td>
              <td className={`${TD} font-medium`}>{lang.name}</td>
              <td className={`${TD} text-right tabular-nums`}>{lang.rating}</td>
              <td className={`${TD} text-right`}>
                <Change value={lang.change} />
              </td>
              <td className={`${TD} text-right tabular-nums text-muted`}>{lang.rankYearAgo}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function DbsTable({ data }: { data: RankDbs }) {
  const [category, setCategory] = useState<string>(DB_CATEGORIES[0].label);
  const match = DB_CATEGORIES.find((item) => item.label === category)?.match ?? null;
  const list = filterDbsByCategory(data.list, match).slice(0, 30);

  return (
    <>
      <SourceNote
        source={data.source}
        fetchedAt={new Date(data.fetchedAt)}
        note="DB-Engines 热度分按网站提及、招聘需求、技术讨论等加权，每月更新；子榜按数据库模型筛选。"
      />
      <div className="flex flex-wrap gap-1.5 border-b border-line px-5 py-3">
        {DB_CATEGORIES.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={category === item.label}
            onClick={() => setCategory(item.label)}
            className={`rounded-[2px] px-2 py-1 text-micro transition-colors duration-150 ${
              category === item.label
                ? "bg-accent-soft font-medium text-accent-ink"
                : "text-ink/70 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-line">
            <th className={TH}>#</th>
            <th className={TH}>数据库</th>
            <th className={TH}>模型</th>
            <th className={`${TH} text-right`}>热度分</th>
            <th className={`${TH} text-right`}>环比</th>
            <th className={`${TH} text-right`}>同比</th>
          </tr>
        </thead>
        <tbody>
          {list.map((db) => (
            <tr key={db.name} className="border-b border-line last:border-b-0">
              <td className={`${TD} tabular-nums text-muted`}>{db.rank}</td>
              <td className={`${TD} font-medium`}>{db.name}</td>
              <td className={`${TD} max-w-[220px] truncate text-muted`}>{db.models}</td>
              <td className={`${TD} text-right tabular-nums`}>{db.score.toFixed(2)}</td>
              <td className={`${TD} text-right`}>
                <Change value={db.changeMonth} />
              </td>
              <td className={`${TD} text-right`}>
                <Change value={db.changeYear} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** 榜单页：左栏选方向，三个 tab 对应三个一手源，各自标注方法论与抓取日期 */
export function RankView({ models, langs, dbs }: { models: RankModels; langs: RankLangs; dbs: RankDbs }) {
  const [tab, setTab] = useState<Tab>("models");
  const count = tab === "models" ? models.list.length : tab === "langs" ? langs.list.length : dbs.list.length;

  return (
    <SiteShell
      left={
        <RailList
          title="榜单"
          items={TABS.map((item) => ({
            label: item.label,
            pressed: tab === item.key,
            onSelect: () => setTab(item.key),
          }))}
        />
      }
    >
      <div className="panel min-w-0">
        <div className="flex items-center border-b border-line px-5 py-3">
          <p className="text-small font-semibold text-ink">
            {TABS.find((item) => item.key === tab)?.label}榜
          </p>
          <p className="ml-auto text-micro tabular-nums text-muted">{count} 条</p>
        </div>
        {tab === "models" ? <ModelsTable data={models} /> : null}
        {tab === "langs" ? <LangsTable data={langs} /> : null}
        {tab === "dbs" ? <DbsTable data={dbs} /> : null}
      </div>
    </SiteShell>
  );
}
