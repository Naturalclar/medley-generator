import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config.js";

// WebKit / iPad でも確認するファイル。クリップボードの読み取り権限
// (context.grantPermissions(["clipboard-read"]))は WebKit に無いので、コピー結果を
// 検証する pool-and-setlist / setlist-presentation は Chromium だけで走らせる(#387)。
export default defineConfig({
  ...base,
  testMatch: ["scores.spec.ts", "compact-filters.spec.ts", "utaten.spec.ts"],
  projects: [
    {
      name: "webkit-ipad",
      use: { ...devices["iPad Pro 11"], browserName: "webkit" },
    },
  ],
});
