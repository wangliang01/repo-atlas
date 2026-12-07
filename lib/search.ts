/**
 * 全站搜索的纯匹配层。索引由服务端构建（见 search-index.ts），这里不碰 fs，
 * 客户端组件和 Node 测试都能直接跑。
 */
export type SearchKind = "repo" | "note" | "ranking" | "quiz";

export type SearchEntry = {
  /** 稳定唯一键，React key 与去重都用它 */
  id: string;
  kind: SearchKind;
  title: string;
  subtitle: string;
  /** 站内路由，点击直达 */
  href: string;
  /** 补充检索词，例如标签、技术栈、专题名 */
  keywords: string;
  /** 项目/条目的主代码标识（如 owner/repo），命中时给予最高权重 */
  codeName?: string;
  /** 结果展示用的精炼辅助标识（如 owner/repo · 工位 · 形态） */
  meta?: string;
  /** 清洗后的详情正文或题目解析，由静态 JSON 索引按需下发 */
  body?: string;
};

export const SEARCH_KIND_LABEL: Record<SearchKind, string> = {
  repo: "精选项目",
  note: "笔记",
  ranking: "榜单",
  quiz: "测验",
};

/** 面向本仓库场景的轻量双向同义词表（权重严格低于原词直出） */
const SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ["llm", "大模型", "大语言模型", "语言模型"],
  ["rag", "检索增强", "知识库"],
  ["tts", "语音合成", "声音克隆", "配音", "语音生成"],
  ["prompt", "提示词", "提示工程", "提示词工程"],
  ["crawler", "爬虫", "抓取", "采集"],
  ["workflow", "工作流", "流水线", "sop"],
  ["agent", "智能体", "代理"],
  ["memory", "记忆", "长期记忆"],
  ["review", "代码审查", "评审", "审查"],
  ["cli", "命令行"],
  ["ui", "界面", "前端组件", "组件库"],
  ["video", "视频", "短视频"],
  ["3d", "三维", "建模"],
  ["mcp", "model context protocol"],
  ["skill", "技能"],
  ["stock", "股票", "自选股"],
  ["ocr", "文字识别"],
  ["sandbox", "沙箱"],
  ["finetune", "微调", "lora"],
  ["reactive", "响应式", "响应系统"],
];

const SYNONYM_MAP = (() => {
  const map = new Map<string, readonly string[]>();
  for (const group of SYNONYM_GROUPS) {
    for (const term of group) {
      map.set(
        term,
        group.filter((other) => other !== term),
      );
    }
  }
  return map;
})();

const ZH_SEGMENTER = new Intl.Segmenter("zh-CN", { granularity: "word" });
const ZH_PREFIX_ATTACH = new Set("大小微超全多单双跨自纯零高低快慢热冷新老非无反重软硬云端".split(""));
const ZH_SUFFIX_ATTACH = new Set("化流式器库栏行层端版图表格帧组法集体性度率面源感风味栈卡页题榜".split(""));
const ZH_STOP_SINGLE = new Set("的了和与及把用做在是给为到从被让对就并而或".split(""));

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compactText(value: string): string {
  return value.toLowerCase().replace(/[\s\-_./:]+/g, "");
}

function isPureAsciiTerm(value: string): boolean {
  return /^[\x21-\x7e]+$/.test(value);
}

/** 仅按字母边界判断词边界（允许 vue 匹配 vue3、vue.js、vuejs），避开 godot/reactive 等单词内部子串 */
function matchAsciiWord(text: string, term: string): boolean {
  if (!/^[a-z0-9]/.test(term) || !/[a-z0-9]$/.test(term)) {
    return text.includes(term);
  }
  const pattern = new RegExp(`(?:^|[^a-z])${escapeRegExp(term)}(?=$|[^a-z]|(?:js|ts|py)\\b)`, "i");
  return pattern.test(text);
}

function matchAsciiPrefix(text: string, term: string): boolean {
  if (!/^[a-z0-9]/.test(term)) return text.includes(term);
  const pattern = new RegExp(`(?:^|[^a-z])${escapeRegExp(term)}`, "i");
  return pattern.test(text);
}

/**
 * 把无空格中文复合长词拆成有意义的实词词根，解决「股票分析 / 记忆助手 / 大模型微调 / 小红书自动发布」
 * 因文章用字略有间隔或未手打空格而查不到的问题。
 */
export function segmentChineseWords(zh: string): string[] {
  const raw = [...ZH_SEGMENTER.segment(zh)]
    .filter((item) => item.isWordLike)
    .map((item) => item.segment);
  if (raw.length <= 1) return raw;

  // 第一步：先将连续 ≥2 个单字合并（如「小/红/书」→「小红书」、「组/件/库」→「组件库」）
  const pass1: string[] = [];
  let singleRun = "";
  for (const seg of raw) {
    if (seg.length === 1 && !ZH_STOP_SINGLE.has(seg)) {
      singleRun += seg;
    } else {
      if (singleRun) {
        pass1.push(singleRun);
        singleRun = "";
      }
      if (seg.length > 1 || !ZH_STOP_SINGLE.has(seg)) {
        pass1.push(seg);
      }
    }
  }
  if (singleRun) pass1.push(singleRun);

  // 第二步：处理孤立单字（如「大+模型」→「大模型」、「自动+化」→「自动化」）
  const merged: string[] = [];
  for (let i = 0; i < pass1.length; i++) {
    const cur = pass1[i];
    if (cur.length === 1) {
      const next = pass1[i + 1];
      if (next && next.length >= 2 && ZH_PREFIX_ATTACH.has(cur)) {
        merged.push(cur + next);
        i++;
        continue;
      }
      if (merged.length > 0 && ZH_SUFFIX_ATTACH.has(cur)) {
        merged[merged.length - 1] += cur;
        continue;
      }
      if (next && next.length >= 2) {
        merged.push(cur + next);
        i++;
        continue;
      }
    }
    merged.push(cur);
  }

  return merged.length > 0 ? merged : [zh];
}

/** 将不含空白的查询片段再按中英边界切开（如「ai记忆助手」→ ["ai", "记忆助手"]） */
function splitMixedSegments(part: string): string[] {
  const segments = part.match(/[一-鿿]+|[^一-鿿]+/g);
  return segments ? segments.filter(Boolean) : [part];
}

/** 从文本中提取「去符号独立词」及「相邻两词无间隔拼接」（如 spec-kit → speckit、Claude Code → claudecode），避免子串误劈单词 */
function extractCompactWords(text: string): Set<string> {
  const words = new Set<string>();
  const tokens = text.toLowerCase().match(/[a-z0-9][a-z0-9\-_./:+]*/g);
  if (!tokens) return words;
  let prev = "";
  for (const token of tokens) {
    const clean = token.replace(/[\-_./:+]+/g, "");
    if (!clean) continue;
    words.add(clean);
    if (prev && clean !== prev) {
      words.add(prev + clean);
    }
    prev = clean;
  }
  return words;
}

type PreparedEntry = {
  entry: SearchEntry;
  codeName: string;
  shortName: string;
  title: string;
  subtitle: string;
  keywords: string;
  body: string;
  compactCodeName: string;
  compactShortName: string;
  compactMetaWords: Set<string>;
  compactBodyWords: Set<string>;
};

const preparedCache = new WeakMap<SearchEntry, PreparedEntry>();

function prepareEntry(entry: SearchEntry): PreparedEntry {
  const cached = preparedCache.get(entry);
  if (cached) return cached;

  const codeName = (entry.codeName ?? "").toLowerCase();
  const slash = codeName.indexOf("/");
  const shortName = slash >= 0 ? codeName.slice(slash + 1) : codeName;
  const title = entry.title.toLowerCase();
  const subtitle = entry.subtitle.toLowerCase();
  const keywords = entry.keywords.toLowerCase();
  const body = (entry.body ?? "").toLowerCase();

  const prepared: PreparedEntry = {
    entry,
    codeName,
    shortName,
    title,
    subtitle,
    keywords,
    body,
    compactCodeName: compactText(codeName),
    compactShortName: compactText(shortName),
    compactMetaWords: extractCompactWords(`${codeName} ${title} ${subtitle} ${keywords}`),
    compactBodyWords: extractCompactWords(body),
  };
  preparedCache.set(entry, prepared);
  return prepared;
}

const FIELD_WEIGHTS = {
  codeExact: 20,
  codePart: 12,
  title: 10,
  subtitle: 6,
  keywords: 4,
  body: 2,
} as const;

/** 计算单个原子词（不含空白与混合拆词）在条目的最高命中分 */
function scoreAtom(p: PreparedEntry, atom: string, allowPrefixFallback: boolean): number {
  const ascii = isPureAsciiTerm(atom);
  const compactAtom = compactText(atom);

  const hit = (text: string): boolean => {
    if (!text) return false;
    if (!ascii) return text.includes(atom);
    if (matchAsciiWord(text, atom)) return true;
    if (allowPrefixFallback) return matchAsciiPrefix(text, atom);
    return false;
  };

  let best = 0;

  if (p.shortName && (p.shortName === atom || (compactAtom.length >= 4 && p.compactShortName === compactAtom))) {
    best = Math.max(best, FIELD_WEIGHTS.codeExact);
  } else if (p.codeName && (hit(p.codeName) || (compactAtom.length >= 4 && p.compactCodeName.includes(compactAtom)))) {
    best = Math.max(best, FIELD_WEIGHTS.codePart);
  }

  if (hit(p.title)) best = Math.max(best, FIELD_WEIGHTS.title);
  if (hit(p.subtitle)) best = Math.max(best, FIELD_WEIGHTS.subtitle);
  if (hit(p.keywords)) best = Math.max(best, FIELD_WEIGHTS.keywords);

  if (ascii && compactAtom.length >= 4 && best === 0 && p.compactMetaWords.has(compactAtom)) {
    best = Math.max(best, FIELD_WEIGHTS.keywords * 0.85);
  }

  if (p.body) {
    if (hit(p.body)) {
      best = Math.max(best, FIELD_WEIGHTS.body);
      // 正文高频命中微加权，压过正文偶提一嘴的项目
      let count = 0;
      let from = 0;
      while (count < 4) {
        const idx = p.body.indexOf(atom, from);
        if (idx < 0) break;
        count++;
        from = idx + atom.length;
      }
      if (count >= 3 && best === FIELD_WEIGHTS.body) {
        best += 0.8;
      }
    } else if (ascii && compactAtom.length >= 4 && p.compactBodyWords.has(compactAtom)) {
      best = Math.max(best, FIELD_WEIGHTS.body * 0.9);
    }
  }

  return best;
}

/** 对一个自然词段匹配：原词(1.0) > 中文切词全部命中(0.7) > 同义词(0.45) */
function scoreSegment(p: PreparedEntry, segment: string, allowPrefixFallback: boolean): number {
  const direct = scoreAtom(p, segment, allowPrefixFallback);
  if (direct > 0) return direct;

  // 中文长度 >= 3 时，自动按词根切分（如「股票分析」→「股票」「分析」），要求全部分解词根命中
  if (/^[一-鿿]{3,}$/.test(segment)) {
    const subWords = segmentChineseWords(segment);
    if (subWords.length > 1) {
      let sum = 0;
      let allHit = true;
      for (const word of subWords) {
        let s = scoreAtom(p, word, allowPrefixFallback);
        if (s === 0) {
          // 单个子词根允许走一次同义词（例如「语音合成」里已覆盖、「大模型微调」中微调→lora）
          const syns = SYNONYM_MAP.get(word);
          if (syns) {
            for (const syn of syns) {
              const ss = scoreAtom(p, syn, false);
              if (ss > 0) {
                s = ss * 0.55;
                break;
              }
            }
          }
        }
        if (s === 0) {
          allHit = false;
          break;
        }
        sum += s;
      }
      if (allHit) return (sum / subWords.length) * 0.7;
    }
  }

  // 同义词扩展兜底（得分折半，绝不压过原词直接命中）
  const synonyms = SYNONYM_MAP.get(segment);
  if (synonyms) {
    let bestSyn = 0;
    for (const syn of synonyms) {
      bestSyn = Math.max(bestSyn, scoreAtom(p, syn, false));
    }
    if (bestSyn > 0) return bestSyn * 0.45;
  }

  return 0;
}

function scoreEntry(p: PreparedEntry, groups: readonly string[], allowPrefixFallback: boolean): number {
  let total = 0;
  for (const group of groups) {
    // 优先整组直接匹配，其次按中英边界拆开逐段匹配（如「ai记忆」→「ai」+「记忆」）
    const whole = scoreSegment(p, group, allowPrefixFallback);
    if (whole > 0) {
      total += whole;
      continue;
    }
    const subSegments = splitMixedSegments(group);
    if (subSegments.length <= 1) return 0;

    let subSum = 0;
    for (const sub of subSegments) {
      const s = scoreSegment(p, sub, allowPrefixFallback);
      if (s === 0) return 0;
      subSum += s;
    }
    total += (subSum / subSegments.length) * 0.85;
  }
  return total;
}

/** 打分并过滤，同分保持索引顺序；优先词边界精确匹配，无结果时才退回到前缀兜底 */
function rankEntries(
  entries: readonly SearchEntry[],
  terms: readonly string[],
): { entry: SearchEntry; score: number }[] {
  const prepared = entries.map(prepareEntry);

  const strict = prepared
    .map((p) => ({ entry: p.entry, score: scoreEntry(p, terms, false) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  if (strict.length > 0) return strict;

  return prepared
    .map((p) => ({ entry: p.entry, score: scoreEntry(p, terms, true) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}

function parseTerms(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function search(
  entries: readonly SearchEntry[],
  query: string,
  limit = 20,
): SearchEntry[] {
  const terms = parseTerms(query);
  if (terms.length === 0 || limit <= 0) return [];

  return rankEntries(entries, terms)
    .slice(0, limit)
    .map(({ entry }) => entry);
}

export type SearchGroup = {
  kind: SearchKind;
  label: string;
  entries: SearchEntry[];
};

const KIND_ORDER: readonly SearchKind[] = ["repo", "note", "ranking", "quiz"];

/** 按资源类型分组；空组不出现，类型顺序固定，与结果内部的得分顺序无关 */
export function groupSearchResults(entries: readonly SearchEntry[]): SearchGroup[] {
  return KIND_ORDER.map((kind) => ({
    kind,
    label: SEARCH_KIND_LABEL[kind],
    entries: entries.filter((entry) => entry.kind === kind),
  })).filter((group) => group.entries.length > 0);
}

/**
 * 先按类型分组、再按组限量。全局截断会让命中多的类型把其它类型整组挤掉
 * （搜 Agent 时精选几百条，测验题一条不剩），所以每个 kind 单独留名额。
 */
export function searchGrouped(
  entries: readonly SearchEntry[],
  query: string,
  perKindLimit = 6,
): SearchGroup[] {
  const terms = parseTerms(query);
  if (terms.length === 0 || perKindLimit <= 0) return [];

  const ranked = rankEntries(entries, terms);
  return KIND_ORDER.map((kind) => ({
    kind,
    label: SEARCH_KIND_LABEL[kind],
    entries: ranked
      .filter(({ entry }) => entry.kind === kind)
      .slice(0, perKindLimit)
      .map(({ entry }) => entry),
  })).filter((group) => group.entries.length > 0);
}
