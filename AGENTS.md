# Repo Atlas

我跑过的开源项目、和它们的真实成色的个人技术名片。给面试官（全栈 / AI 应用方向）看，不是内容平台。

## 技术栈
- 语言 / 运行时：TypeScript strict / Node 24
- 框架：Next.js 15 App Router（全站静态优先）
- 包管理器：pnpm
- 数据存储：`content/**/*.mdx`（Git 即 CMS，无数据库）

## 命令
> 只跑最小范围，不要每次跑全量。

| 用途 | 命令 |
|---|---|
| 装依赖 | `pnpm install` |
| 启动开发 | `pnpm dev` |
| 类型检查 | `pnpm typecheck` |
| 单文件测试 | `node --test lib/schema.test.ts` |
| 全量测试 | `node --test` |
| Lint 单文件 | `pnpm lint <path>` |
| 构建 | `pnpm build` |
| 图片 alt 检查（扫构建产物） | `pnpm check:alt` |
| 同步 AI 精选快照（GitHub API） | `pnpm sync:picks [--dry-run]` |
| 同步榜单数据（一手源抓取） | `pnpm sync:rank` |
| 部署到线上 | `bash scripts/deploy.sh` |

## 信息架构
主导航四项：首页 `/`、榜单 `/rankings`、笔记 `/notes`、测验 `/quiz`。旧的表格榜单 `/rank` 保留（数据由 `pnpm sync:rank` 维护），线上 308 重定向到 `/rankings`。`/picks` 与 `/projects` 两条旧列表路由已删（T-014）：列表页 308 到 `/`，详情页 404。

三个列表页共用 `components/site-shell.tsx` 的三栏（左索引 / 中 feed / 右个人信息）：`md` 起出左栏，`xl` 起才出右栏，更窄时右栏内容降级到 feed 末尾的 `ShellStrip`。宽度常量在 `lib/layout.ts`，但栅格 className 必须写字面量——Tailwind v4 不扫模板字符串。

## 视觉语言
掘金式信息流：灰画布 + 白卡片（`.panel`，4px 圆角）+ 蓝主色 + 无衬线。掘金改版后实测：外层 1200（`main-container`）、中栏 720、右栏 260、行高约 99px、摘要单行、每行独立白卡。本项目在「有右栏页（榜单、笔记）」按「24 + 180 + 20 + 720 + 20 + 260 + 24 = 1248」取整；首页去掉右栏并放宽中栏，同样用 1248 容器（中栏 1000）；仅测验页维持 968 窄档。数值以 `app/globals.css` 顶部注释和 `lib/layout.ts` 为准。

- 蓝色分三个 token，别混用：`--accent` 只做填充和装饰；`--accent-ink` 是所有 ≤16px 的蓝字；`--accent-fill` 是实心按钮/徽章底（配白字）。一个 `#1e80ff` 当文字只有 3.76:1，过不了 AA。
- 没有衬线字体。`--font-serif` 已经删掉，别再加回来。
- 字号六档：28 / 24 / 18 / 16 / 13 / 12。
- 两个实测踩过的坑：aside 不能加 `self-start`（sticky 失去行程）；feed 面板不能加 `overflow-hidden`（它会变成 sticky 的包含块，`top-[60px]` 改成从面板顶算）。两条都有测试锁着。
- 正文插图两条产线：示意图写内联 `<svg>`（外部 svg 文件拿不到 CSS 变量，暗色会糊），套 `components/figure.tsx` 的 `<Figure>`；截图走 `public/shots/<slug>/` + `![]()`，`proseComponents` 的 `img` 已带懒加载和宽度约束。技术示意图不许用 AI 生图。
- 榜单频道例外：品牌 Logo 用官方原色（Gemini 四色渐变等），不改写成站点 token，暗色下也要能看清；占比条以真实最大值为基准，不人为放大微小分差。榜单专属配色收在 `app/ranking-colors.css`，不污染全局 token。

## 分类规范（详情页 frontmatter）

分类分两层，各回答一个问题，不许互相兼任（ADR-0003、ADR-0004）：

| 维度 | 字段 | 回答 | 取值 |
|---|---|---|---|
| 工位 | `domains` | 一人团队里哪个工位缺人时找它（1–3 个，主工位放第一） | `产品`、`设计`、`前端`、`后端`、`测试`、`运维`、`工作流`、`Agent`、`AI 工具`、`逆向安全`、`爬虫与数据`、`视频音频`、`文案写作`、`3D`、`游戏`、`学习办公` |
| 形态 | `forms` | 读者从哪儿打开它（1–2 个） | `CLI`、`桌面应用`、`Web 应用`、`移动应用`、`插件`、`MCP 服务`、`Skill`、`提示词`、`SDK 与库`、`自托管服务`、`数据集`、`文档与模板` |

- 工位按「一人公司虚拟团队」命名：能直接归某个岗位或具体产出（前端 / 设计 / 视频音频 / 爬虫与数据）的，不随便扔进 `Agent`、`AI 工具` 或 `工作流`。
  - `工作流` 只放跨工位的通用工程方法论、规格评审、团队工单签收与工程纪律（SOP）；单一工种的流水线工具（测试流、视频流、游戏 UI 流）留在原工位（ADR-0004）。
  - `Agent` 只放通用智能体本体、调度控制面、多代理工作台与长期记忆；
  - `AI 工具` 只放给 AI 或人配对使用的通用底座工具（AI 浏览器、多模型网关、桌控接口、省 Token 压缩层、提示词资料库等）；
  - `爬虫与数据` 负责抓网页、社媒采集、跨平台调研、态势情报与股票量化（区别于攻防/反分析的 `逆向安全`）。
- 形态只写交付方式，一个标签只说一件事，不许用斜杠复合。Agent 运行时、记忆、编排这些是工位/角色，不是形态，落回上面的 12 个之一。
- 两层都不写「通用」「其他」这类兜底值：不属于任何一类的项目不收。
- 两个维度在页面上用 `、` 连接，不用 `/`。列表行固定显示每层首项：工位（灰）、形态（蓝）；不再保留单独的「身份」层。
- 标签是编辑判断：依据 README 与详情页正文逐篇人工给出，不跑脚本批量算。读者指出某篇归属不对时，改那一篇并说明依据，不要顺手重洗全站。
- 首页左栏只保留「工位」单轴筛选：切换工位或排序开关后页面滚回列表顶。

## 写作规范（项目详情页）

右栏目录固定五问，标题逐字使用，不各写各的：

| 顺序 | 标题 | 这一节回答什么 |
|---|---|---|
| 1 | `## 它是什么` | 定义、范围、由哪些部分组成、给谁用 |
| 2 | `## 它替掉了什么麻烦` | 之前怎么做、痛点在哪、和同类方案的差别 |
| 3 | `## 跑起来要几步` | 前置条件、安装命令、首跑步骤、预期结果、常见卡点 |
| 4 | `## 它把复杂度放在哪` | 核心机制、数据流、关键抽象、这样做的代价 |
| 5 | `## 什么时候别用它` | 许可证、平台 / 硬件 / 模型依赖、隐私安全、运维成本、不适合谁 |
| 6 | `## 来源` | GitHub 链接与 README sha；**不进入右栏目录** |

- 每节第一句直接回答标题，不铺垫；标题不具体化，靠首句和正文承载每篇的独特内容。
- 事实分三层：README 的说法写「README 称 / README 说」；README 没交代的写「README 未说明」；自己的取舍写「编辑判断」。
- 正文 1500–2000 汉字（不含代码块与「来源」）。
- `banner` 只从 README 取真实产品截图、demo 或封面；只有徽章、赞助商 logo、应用图标、wordmark 或没有图时留空，不放占位图。
- 标题是目录锚点：改标题必须同步 `lib/schema.ts` 的 `REPO_DETAIL_SECTIONS`、相关测试与目录组件。
- MDX 正文禁裸写占位尖括号或花括号路径（如 `<version>`、`{en,ko}`）：`next-mdx-remote` 会把它们当 JSX 标签或 JS 表达式并在静态构建期整站报错。字面量一律包进反引号 `` `<version>` ``；`lib/mdx-prose.test.ts` 已锁死，新增 `content/**/*.mdx` 后必须通过测试并实际跑通 `pnpm build` 才能推 `master`。

## 全站搜索

搜索采用「两档静态索引 + 零依赖混合匹配」，规则同时由 `lib/search.test.ts` 与 `lib/components.test.ts` 锁着：

- **索引分层**：`app/layout.tsx` 与 `app/not-found.tsx` 只允许传 `buildSearchIndex({ includeBody: false })`，防止百万字节正文复制到 140+ 张静态 HTML；打开搜索面板或悬停触发器时再按需拉取并缓存 `/search-index.json`（`app/search-index.json/route.ts` 固定 `dynamic = "force-static"`）。
- **权重边界**：`snap.language`、`peers`、`description` 和清洗后的正文放低权重 `body`（2 分），绝不放高权重 `keywords`（4 分），避免「Python 项目太多把编程语言榜压到第 47 名」或「别人提一嘴 Playwright 压过 `microsoft/playwright` 本尊」。
- **匹配与输入保护**：英文词按词边界匹配并用独立词集合做去符号兼容（`speckit` / `nextjs`），禁用整串 `.includes()` 防止 `go` 误伤 `godot`、`react` 误伤 `reactive`；中文长词无空格切分走 `Intl.Segmenter("zh-CN")`；`SiteSearch` 的 `onKeyDown` 必须拦截 `isComposing` 避免输入法上屏误跳转。

## 工作流
1. 改完先跑「类型检查 + 本次涉及的测试」，全绿再继续。
2. 一次只做一个最小改动，做完停下来说明改了什么。
3. 不许为了让测试通过而修改测试；要改必须先说明理由并获得同意。
4. 提交前跑 Lint；一个 Ticket 一个提交，单次改动 < 200 行。
5. 完成的标准是跑过并贴出输出，不是 diff 看起来对。新增或修改任何 `content/**/*.mdx` 后，推 `master` 前必须额外跑通一次 `pnpm build`，不能只跑 `node --test`（MDX 编译错在构建阶段才会炸）。
6. 跑 `pnpm build` 前先确认没有 `next dev` **或 `next start`** 在跑：两者都占用 `.next`，同时构建会写坏产物。踩过的坑：`next start` 还在跑时重建，构建「成功」但 `.next/server/app/notes/` 整个没了，`/notes/why-mdx` 变成 404。`TaskStop` 只杀 pnpm 外壳，`next` 子进程会残留——用 `Get-CimInstance Win32_Process | Where CommandLine -like "*本项目路径*"` 查出来再杀干净；保险起见 `rm -rf .next` 后重建。

## 部署

线上是 `https://blog.wlv587.top`，跑在一台 1.7G 内存的轻量云上。

- **静态导出，没有 Node 进程**。`next.config.ts` 里 `output: "export"`，构建产物是 `out/`，由服务器上已有的 Caddy 容器直接发文件。给这个站多开一个 Node 进程要吃掉一两百兆，不划算。
- 导出带来两个约束：`next.config` 的 `redirects()` 用不了（`/projects → /` 的 308 写在 `deploy/Caddyfile` 里）；`next/image` 必须 `unoptimized`，否则头像会指向不存在的 `/_next/image`。
- `bash scripts/deploy.sh` 做三件事：构建 → tar 过 ssh → 解到 `/srv/blog`。解压前会清空目录，**但不会替换目录本身**——`/srv/blog` 是 Caddy 容器的 bind mount，换 inode 挂载就断了。
- **推 master 就自动上线**（`.github/workflows/deploy.yml`），所以改笔记只要 commit + push。只改 `.md` 或 `.scratch/**` 的推送会跳过构建。本地仍然可以手动跑 `scripts/deploy.sh`。
- `.github/workflows/picks.yml` 每天 4 次同步精选，有变化时也会在 CI 里跑一遍 `scripts/deploy.sh`。picks 的提交是 `GITHUB_TOKEN` 推的，GitHub 不会用它触发 `deploy.yml`，所以那边必须自己部署。两个 workflow 共用 `concurrency: group: deploy`，不会同时动 `/srv/blog`。
- 两个 workflow 都靠仓库 Secrets 里的 `DEPLOY_HOST` / `DEPLOY_SSH_KEY` ssh 到服务器——这把钥匙在 `root` 的 `authorized_keys` 里，泄露就等于交出服务器，换机器时记得一起换。
- 80/443 由 Docker 里的 `edge_caddy` 持有，宿主机上的 nginx 没在跑。改站点配置是改 `/opt/edge/Caddyfile`（仓库里 `deploy/Caddyfile` 是副本），改完 `docker exec edge_caddy caddy reload --config /etc/caddy/Caddyfile` 热加载，不要 `docker compose up -d` 除非要加挂载。
- 证书由 Caddy 自动申请续期，不用管。

## 红线
- NEVER 新增依赖，除非 Ticket 写明并获同意。
- NEVER 用 `any` / `@ts-ignore` 绕过类型错误，去修根因。
- NEVER 让 `app/` 下出现动态渲染（`force-dynamic` / `revalidate = 0`）；`output: "export"` 已经把这条路堵死了。
- NEVER 改动 `globals.css` 的 token 数值或新增字号档位，除非 Ticket 明确要求并附对比度验证。
- 注释只写「为什么」，不写「做什么」。

## 验收
见 `SPEC.md` 的验收标准；每个 Ticket 的 AC 见 `.scratch/tickets/` 对应文件。

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context repo (`GLOSSARY.md` and `docs/adr/` at the repo root). See `docs/agents/domain.md`.

