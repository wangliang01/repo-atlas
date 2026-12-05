import assert from "node:assert/strict";
import { test } from "node:test";
import { search, searchGrouped, groupSearchResults, SEARCH_KIND_LABEL, type SearchEntry } from "./search.ts";
import { buildSearchIndex } from "./search-index.ts";

const fixture: readonly SearchEntry[] = [
  {
    id: "repo:vuejs--core",
    kind: "repo",
    title: "Vue 3 源码精读",
    subtitle: "响应式系统与编译器",
    href: "/picks/vuejs--core",
    keywords: "vuejs core 前端 框架",
  },
  {
    id: "note:vue3-ref-value",
    kind: "note",
    title: "Vue3 的 ref 为什么需要 .value",
    subtitle: "从源码看响应式",
    href: "/notes/vue3-ref-value",
    keywords: "源码 前端",
  },
  {
    id: "repo:agent-sdk",
    kind: "repo",
    title: "Agent 编排框架",
    subtitle: "工具调用与多步规划",
    href: "/picks/agent-sdk",
    keywords: "agent llm 框架",
  },
  {
    id: "ranking:languages",
    kind: "ranking",
    title: "编程语言榜单",
    subtitle: "TIOBE 前 30",
    href: "/rankings/languages",
    keywords: "python c java javascript rust",
  },
  {
    id: "quiz:agent-max-steps",
    kind: "quiz",
    title: "Agent 为什么要设最大步数",
    subtitle: "Agent · 基础",
    href: "/quiz",
    keywords: "agent 工具调用",
  },
];

test("关键词命中标题、副标题与关键词", () => {
  assert.deepEqual(
    search(fixture, "vue").map((entry) => entry.id).sort(),
    ["note:vue3-ref-value", "repo:vuejs--core"],
  );
  // 只在 keywords 里出现的词也能命中
  assert.equal(search(fixture, "python")[0]?.id, "ranking:languages");
});

test("大小写不敏感", () => {
  assert.deepEqual(
    search(fixture, "VUE").map((entry) => entry.id),
    search(fixture, "vue").map((entry) => entry.id),
  );
  assert.deepEqual(
    search(fixture, "Agent").map((entry) => entry.id),
    search(fixture, "agent").map((entry) => entry.id),
  );
});

test("空查询与纯空白返回空结果", () => {
  assert.deepEqual(search(fixture, ""), []);
  assert.deepEqual(search(fixture, "   "), []);
});

test("多类型命中：一个词可同时命中精选、笔记、榜单与测验", () => {
  const agentKinds = new Set(search(fixture, "agent").map((entry) => entry.kind));
  assert.ok(agentKinds.has("repo"), "agent 应命中精选");
  assert.ok(agentKinds.has("quiz"), "agent 应命中测验");

  const vueKinds = new Set(search(fixture, "vue").map((entry) => entry.kind));
  assert.ok(vueKinds.has("repo"), "vue 应命中精选");
  assert.ok(vueKinds.has("note"), "vue 应命中笔记");
});

test("多词查询要求每个词都命中", () => {
  assert.deepEqual(
    search(fixture, "vue 源码").map((entry) => entry.id).sort(),
    ["note:vue3-ref-value", "repo:vuejs--core"],
  );
  assert.deepEqual(search(fixture, "vue python"), []);
});

test("标题命中排在只有关键词命中的结果之前", () => {
  const entries: SearchEntry[] = [
    { id: "kw", kind: "repo", title: "某项目", subtitle: "", href: "/picks/x", keywords: "agent" },
    { id: "title", kind: "repo", title: "Agent 框架", subtitle: "", href: "/picks/y", keywords: "" },
  ];
  assert.deepEqual(search(entries, "agent").map((entry) => entry.id), ["title", "kw"]);
});

test("真实索引覆盖四类资源且链接指向对应路由", () => {
  const index = buildSearchIndex();
  const kinds = new Set(index.map((entry) => entry.kind));
  assert.deepEqual([...kinds].sort(), ["note", "quiz", "ranking", "repo"]);

  for (const entry of index) {
    if (entry.kind === "repo") assert.match(entry.href, /^\/picks\/[\w.-]+$/);
    if (entry.kind === "note") assert.match(entry.href, /^\/notes\/[\w.-]+$/);
    if (entry.kind === "ranking") {
      assert.match(entry.href, /^\/rankings\/(models|languages|databases)$/);
    }
    if (entry.kind === "quiz") assert.equal(entry.href, "/quiz");
  }

  // 77 个精选 + 6 篇笔记 + 3 张榜 + 至少 12 道题
  assert.ok(index.length >= 77 + 6 + 3 + 12, `索引只有 ${index.length} 条`);
});

test("真实索引里能搜到真实条目", () => {
  const index = buildSearchIndex();
  assert.ok(
    search(index, "python").some(
      (entry) => entry.kind === "ranking" && entry.href === "/rankings/languages",
    ),
    "python 应命中编程语言榜",
  );
  assert.ok(search(index, "vue").some((entry) => entry.kind === "note"), "vue 应命中笔记");
  // 分组展示时每类各留名额，精选命中再多也挤不掉测验
  assert.ok(
    searchGrouped(index, "Agent", 24).some((group) => group.kind === "quiz"),
    "Agent 应命中测验",
  );
});

test("中文类型词能命中对应类型：架构、源码、测验、笔记", () => {
  const index = buildSearchIndex();
  const kindsFor = (query: string) =>
    new Set(search(index, query, index.length).map((entry) => entry.kind));

  assert.ok(kindsFor("架构").has("note"), "搜「架构」应命中笔记");
  assert.ok(kindsFor("源码").has("note"), "搜「源码」应命中笔记");
  assert.ok(kindsFor("测验").has("quiz"), "搜「测验」应命中测验题");
  assert.ok(kindsFor("笔记").has("note"), "搜「笔记」应命中笔记");
});

test("先分组再限量：某一类命中远超 limit，也不挤掉其它类型", () => {
  const manyRepos: SearchEntry[] = Array.from({ length: 40 }, (_, i) => ({
    id: `repo:${i}`,
    kind: "repo" as const,
    title: `Agent 项目 ${i}`,
    subtitle: "",
    href: `/picks/${i}`,
    keywords: "",
  }));
  const oneQuiz: SearchEntry = {
    id: "quiz:agent",
    kind: "quiz",
    title: "Agent 步数",
    subtitle: "",
    href: "/quiz",
    keywords: "",
  };
  const entries = [...manyRepos, oneQuiz];

  const groups = searchGrouped(entries, "agent", 5);
  const quiz = groups.find((group) => group.kind === "quiz");
  assert.ok(quiz, "精选命中 40 条时测验组被挤掉了");
  assert.equal(quiz.entries[0]?.id, "quiz:agent");

  // 每类最多 limit 条
  const repo = groups.find((group) => group.kind === "repo");
  assert.equal(repo?.entries.length, 5);
  // 全局 search 仍然按整体 limit 截断
  assert.equal(search(entries, "agent", 5).length, 5);
});

test("searchGrouped 的默认上限按类生效", () => {
  const entries: SearchEntry[] = [
    ...Array.from({ length: 3 }, (_, i) => ({
      id: `repo:${i}`,
      kind: "repo" as const,
      title: "Agent",
      subtitle: "",
      href: `/picks/${i}`,
      keywords: "",
    })),
    { id: "note:a", kind: "note" as const, title: "Agent", subtitle: "", href: "/notes/a", keywords: "" },
  ];
  const groups = searchGrouped(entries, "agent");
  assert.deepEqual(
    groups.map((group) => group.kind),
    ["repo", "note"],
  );
  assert.equal(groups[0]?.entries.length, 3);
});

test("结果数量受 limit 约束", () => {
  assert.equal(search(fixture, "a", 1).length, 1);
  assert.ok(search(fixture, "a").length > 1, "fixture 里 a 应命中多条，才能验证 limit 生效");
});

test("分组按固定类型顺序展示，空组不出现", () => {
  const groups = groupSearchResults(search(fixture, "agent"));
  assert.deepEqual(
    groups.map((group) => group.kind),
    ["repo", "quiz"],
    "只出现有结果的类型，顺序固定为精选/笔记/榜单/测验",
  );
  assert.equal(groups[0].label, SEARCH_KIND_LABEL.repo);
  assert.deepEqual(groupSearchResults([]), []);
});
