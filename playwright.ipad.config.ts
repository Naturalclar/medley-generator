import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config.js";

// Chromium と同じ全ファイルを WebKit / iPad でも走らせる。コピー結果を読むテストは
// e2e/helpers.ts の allowClipboard が WebKit 用に navigator.clipboard を差し替える(#387)。
export default defineConfig({
  ...base,
  projects: [
    {
      name: "webkit-ipad",
      use: { ...devices["iPad Pro 11"], browserName: "webkit" },
    },
  ],
});
