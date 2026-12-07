/**
 * 构建期索引：把四类资源拍平成一份可检索的数组。
 *
 * 只在服务端调用（依赖 node:fs 读 content/），结果可分两档输出：
 * - 轻量骨架（includeBody: false）：随页面 HTML 下发，0ms 立即可搜；
 * - 完整索引（默认 includeBody: true）：包含详情/笔记/解析全文，经静态 `/search-index.json` 按需下发。
 */
import { getAllNotes, getPicksSnapshot } from "./content.ts";
import { NOTE_KIND_LABEL } from "./labels.ts";
import { QUIZ_QUESTIONS } from "./quiz.ts";
import { RANK_BOARDS, type RankBoard } from "./rankings.ts";
import { getAllRepoDetails } from "./repo-detail.ts";
import type { SearchEntry } from "./search.ts";

let cachedFullIndex: SearchEntry[] | undefined;
let cachedLightIndex: SearchEntry[] | undefined;

/** 去掉代码块、来源尾巴与 Markdown 标记，压缩成纯检索正文 */
function cleanSearchBody(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^## 来源[\s\S]*$/m, "")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[`*_>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildSearchIndex(options: { includeBody?: boolean } = {}): SearchEntry[] {
  const includeBody = options.includeBody ?? true;
  if (includeBody && cachedFullIndex) return cachedFullIndex;
  if (!includeBody && cachedLightIndex) return cachedLightIndex;

  const snapshot = getPicksSnapshot();
  const snapByRepo = new Map(
    (snapshot?.entries ?? []).map((entry) => [entry.repo.toLowerCase(), entry]),
  );

  const repos: SearchEntry[] = getAllRepoDetails().map((detail) => {
    const snap = snapByRepo.get(detail.data.repo.toLowerCase());
    const slash = detail.data.repo.indexOf("/");
    const shortName = slash >= 0 ? detail.data.repo.slice(slash + 1) : detail.data.repo;
    const domain = detail.data.domains[0];
    const form = detail.data.forms[0];
    const meta = [detail.data.repo, domain, form].filter(Boolean).join(" · ");

    const extraContext = [snap?.language ?? "", ...detail.data.peers]
      .filter(Boolean)
      .join(" ");
    const fullBody = includeBody
      ? [extraContext, snap?.description ?? "", cleanSearchBody(detail.body)].filter(Boolean).join(" ")
      : extraContext;

    const entry: SearchEntry = {
      id: `repo:${detail.slug}`,
      kind: "repo",
      title: detail.data.title,
      subtitle: detail.data.summary,
      href: `/picks/${detail.slug}`,
      codeName: detail.data.repo,
      meta,
      keywords: [
        detail.data.repo,
        shortName,
        ...detail.data.domains,
        ...detail.data.forms,
      ]
        .filter(Boolean)
        .join(" "),
      ...(fullBody ? { body: fullBody } : {}),
    };
    return entry;
  });

  const notes: SearchEntry[] = getAllNotes().map((note) => {
    const label = NOTE_KIND_LABEL[note.data.kind];
    const entry: SearchEntry = {
      id: `note:${note.slug}`,
      kind: "note",
      title: note.data.title,
      subtitle: note.data.summary,
      href: `/notes/${note.slug}`,
      meta: `${label} · 笔记`,
      // 内部枚举（source / architecture…）搜不到，补上页面展示的中文标签与「笔记」
      keywords: [note.data.kind, label, "笔记"].join(" "),
    };
    if (includeBody) {
      entry.body = cleanSearchBody(note.body);
    }
    return entry;
  });

  // 榜单按整榜索引：条目在页内，搜索结果落到榜单页即可
  const rankings: SearchEntry[] = RANK_BOARDS.map((board: RankBoard) => {
    const entry: SearchEntry = {
      id: `ranking:${board.key}`,
      kind: "ranking",
      title: `${board.label}榜单`,
      subtitle: board.subtitle,
      href: `/rankings/${board.key}`,
      meta: `${board.source.name} · ${board.source.metric}`,
      keywords: [
        board.source.name,
        board.source.metric,
        ...board.items.map((item) => item.name),
        ...board.items.map((item) => item.vendor ?? ""),
      ]
        .filter(Boolean)
        .join(" "),
    };
    if (includeBody) {
      entry.body = board.items
        .map((item) => `#${item.rank} ${item.name} ${item.vendor ?? ""}`.trim())
        .join(" ");
    }
    return entry;
  });

  const quizzes: SearchEntry[] = QUIZ_QUESTIONS.map((question) => {
    const entry: SearchEntry = {
      id: `quiz:${question.id}`,
      kind: "quiz",
      title: question.question,
      subtitle: `${question.topic} · ${question.difficulty}`,
      // 题目没有独立路由，统一落到测验页
      href: "/quiz",
      meta: `AI 工程测验 · ${question.topic} · ${question.difficulty}`,
      keywords: ["测验", question.topic, question.difficulty, ...question.options].join(" "),
    };
    if (includeBody) {
      entry.body = [
        question.explanation,
        ...question.modelFailures.map((f) => `${f.model} ${f.behavior}`),
      ].join(" ");
    }
    return entry;
  });

  const result = [...repos, ...notes, ...rankings, ...quizzes];
  if (includeBody) {
    cachedFullIndex = result;
  } else {
    cachedLightIndex = result;
  }
  return result;
}
