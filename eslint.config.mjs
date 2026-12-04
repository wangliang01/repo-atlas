import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // .scratch 放截图、临时脚本和 CDP 用的 Chrome profile，都不是项目代码；
    // .claude 是 subagent worktree（每个都带自己的 .next 构建产物），.taste-skill 是本地调研资料
    ignores: [
      ".next/**",
      "node_modules/**",
      "out/**",
      ".scratch/**",
      ".claude/**",
      ".taste-skill/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
