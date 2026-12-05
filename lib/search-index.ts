/**
 * 构建期索引：把四类资源拍平成一份可检索的数组。
 *
 * 只在服务端调用（依赖 node:fs 读 content/），结果作为 props 交给客户端组件；
 * 纯匹配逻辑在 search.ts，那边不碰 fs。
 */
import { getAllNotes } from "./content.ts";
import { NOTE_KIND_LABEL } from "./labels.ts";
import { QUIZ_QUESTIONS } from "./quiz.ts";
import { RANK_BOARDS, type RankBoard } from "./rankings.ts";
import { getAllRepoDetails } from "./repo-detail.ts";
import type { SearchEntry } from "./search.ts";

// 每个静态页都会调一次；内容在构建期不变，缓存一份避免重复解析 77 篇 MDX
let cachedIndex: SearchEntry[] | undefined;

export function buildSearchIndex(): SearchEntry[] {
  if (cachedIndex) return cachedIndex;

  const repos: SearchEntry[] = getAllRepoDetails().map((detail) => ({
    id: `repo:${detail.slug}`,
    kind: "repo",
    title: detail.data.title,
    subtitle: detail.data.summary,
    href: `/picks/${detail.slug}`,
    // 仓库全名、分类标签与对标项目都算检索词
    keywords: [
      detail.data.repo,
      ...detail.data.domains,
      ...detail.data.forms,
      ...detail.data.identities,
      ...detail.data.peers,
    ].join(" "),
  }));

  const notes: SearchEntry[] = getAllNotes().map((note) => ({
    id: `note:${note.slug}`,
    kind: "note",
    title: note.data.title,
    subtitle: note.data.summary,
    href: `/notes/${note.slug}`,
    // 内部枚举（source / architecture…）搜不到，补上页面展示的中文标签与「笔记」
    keywords: [note.data.kind, NOTE_KIND_LABEL[note.data.kind], "笔记"].join(" "),
  }));

  // 榜单按整榜索引：条目在页内，搜索结果落到榜单页即可
  const rankings: SearchEntry[] = RANK_BOARDS.map((board: RankBoard) => ({
    id: `ranking:${board.key}`,
    kind: "ranking",
    title: `${board.label}榜单`,
    subtitle: board.subtitle,
    href: `/rankings/${board.key}`,
    keywords: [
      board.source.name,
      board.source.metric,
      ...board.items.map((item) => item.name),
      ...board.items.map((item) => item.vendor ?? ""),
    ].join(" "),
  }));

  const quizzes: SearchEntry[] = QUIZ_QUESTIONS.map((question) => ({
    id: `quiz:${question.id}`,
    kind: "quiz",
    title: question.question,
    subtitle: `${question.topic} · ${question.difficulty}`,
    // 题目没有独立路由，统一落到测验页
    href: "/quiz",
    keywords: ["测验", question.topic, question.difficulty, ...question.options].join(" "),
  }));

  cachedIndex = [...repos, ...notes, ...rankings, ...quizzes];
  return cachedIndex;
}
