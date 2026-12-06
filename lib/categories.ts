/**
 * 分类分两层，各回答一个问题，不许互相兼任：
 *
 * - 工位（DOMAINS）：参考「一人公司」团队工位，解决哪一环的问题，一个项目 1–3 个；
 * - 形态（FORMS）：读者从哪儿打开它，1–2 个，一个标签只说一件事。
 *
 * 不设「通用 / 其他」这类兜底词：不属于任何一类的项目宁可不收，
 * 兜底类会把差异藏起来，让筛选失去意义。
 */
export const DOMAINS = [
  "产品",
  "设计",
  "前端",
  "后端",
  "测试",
  "运维",
  "工作流",
  "Agent",
  "AI 工具",
  "逆向安全",
  "爬虫与数据",
  "视频音频",
  "文案写作",
  "3D",
  "游戏",
  "学习办公",
] as const;

export type Domain = (typeof DOMAINS)[number];

/** 形态：只描述交付方式。Agent 运行时、记忆、编排这些是工位/角色，不是形态 */
export const FORMS = [
  "CLI",
  "桌面应用",
  "Web 应用",
  "移动应用",
  "插件",
  "MCP 服务",
  "Skill",
  "提示词",
  "SDK 与库",
  "自托管服务",
  "数据集",
  "文档与模板",
] as const;

export type Form = (typeof FORMS)[number];

export const ALL_DOMAINS = "全部";

/** 一个项目最多挂 3 个工位；再多左栏会被挤爆，也不会让人更想点 */
export const MAX_DOMAINS = 3;

/** 形态是标签，最多 2 个；它不该和工位抢主分类的位置 */
export const MAX_FORMS = 2;
