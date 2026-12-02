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
