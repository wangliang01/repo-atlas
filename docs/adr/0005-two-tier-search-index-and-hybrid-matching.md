# 0005: 两档静态搜索索引与零依赖混合匹配

2026-12 修复全站搜索「输关键词几乎查不到东西」的系统性故障。此前搜索只索引 4 个短元数据字段并做整词子串包含，既丢掉了全部详情正文（技术栈、架构、命令、对比），又不支持无空格中文复合词（`股票分析`）、中英混写（`ai记忆`）、同义词（`大模型`、`语音合成`）与符号缩写（`speckit`、`nextjs`）。同时我们为全站静态导出设计了两档索引策略，避免把全文直接内联进所有页面 HTML。

## Considered Options

- **继续把全文放进 `RootLayout` SSR props**：实现最简单，但会把约 1MB 索引复制塞进 140+ 张静态 HTML 里，每张页面凭空暴涨，且 1.7G 轻量云出口带宽会被反复消耗。
- **接入 Pagefind 或 Fuse.js**：增加构建后处理步骤或新增三方依赖，且 Pagefind 在中文复合词与技术栈混合查询上仍需额外调优。
- **两档静态索引 + 零依赖混合匹配（采用）**：`layout.tsx` / `not-found.tsx` 只传 `buildSearchIndex({ includeBody: false })` 保持首屏 0ms 可用；悬停或打开弹窗时拉取静态导出的 `/search-index.json`（`force-static`）并内存单例缓存。匹配层用原生 `Intl.Segmenter("zh-CN")` 切分中文复合词、用独立词 `Set` 容忍符号缩写（`spec-kit` ↔ `speckit`）、用词边界正则隔离英文短词（防 `go` 误命中 `godot`、`react` 误命中 `reactive`），按 `codeName > title > subtitle > keywords > body` 分层打分并保持 `strict -> prefix` 两阶段兜底。

## Consequences

- 站内 140+ 张页面 HTML 体积保持在 ~48KB 轻骨架水平，仅在用户触发搜索时一次请求 `/search-index.json`（gzip/zstd 后约 230KB）。
- `snap.language` 与 `peers` 归入低权重 `body`（2 分），不进入 `keywords`（4 分），确保 `python` 优先命中语言榜、`playwright` 优先命中 `microsoft/playwright` 本尊。
- 不变量已分别由 `lib/search.test.ts`、`lib/components.test.ts` 与 `AGENTS.md` 中的「全站搜索」规则锁死。
