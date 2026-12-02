import { expect, type Page } from "@playwright/test";
import songsData from "../src/data/songs.json" with { type: "json" };
import type { Song } from "../src/lib/types";

/** vite.config.ts の base と同じ。baseURL はオリジンなので、遷移先はここで決める。 */
export const APP_PATH = "/medley-generator/";

/** 実データの曲プール。fixture はここから曲を取って上書きして作る。 */
export const songs = songsData as Song[];

/**
 * アプリを開き、曲プールが描画されるまで待つ。
 *
 * songs.json は非同期取得なので、遷移直後は「読み込み中…」しか出ていない。
 * 自動待機しない操作(count() など)を続けて書いても崩れないよう、ここで待つ。
 * `songs` を渡すと songs.json をその内容に差し替える(実データに依存しないテスト用)。
 */
export async function openApp(page: Page, options: { songs?: unknown[] } = {}) {
  if (options.songs) {
    const json = options.songs;
    await page.route("**/songs.json", (route) => route.fulfill({ json }));
  }
  await page.goto(APP_PATH);
  await expect(page.locator(".pool-count")).toBeVisible();
}

/**
 * コピー結果を `navigator.clipboard.readText()` で読めるようにする。
 *
 * Chromium では権限を与えて実際のクリップボードを使う。WebKit にはクリップボードの
 * 読み取り権限が無い(grantPermissions が受け付けない)ので、`navigator.clipboard` を
 * 「書いた値を覚えておくだけ」のものに差し替える。WebKit で確かめられるのは
 * 「アプリが正しい値を書こうとした」ところまでで、OS のクリップボードへの反映は
 * Chromium 側の実行で確かめている(#387)。
 */
export async function allowClipboard(page: Page) {
  const context = page.context();
  if (context.browser()?.browserType().name() === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    return;
  }
  const install = () => {
    let text = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          text = value;
        },
        readText: async () => text,
      },
    });
  };
  // 今開いているページと、この後の遷移・リロードの両方に効かせる。
  await page.addInitScript(install);
  await page.evaluate(install);
}
