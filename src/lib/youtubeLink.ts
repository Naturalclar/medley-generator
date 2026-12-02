import { YOUTUBE_ID_PATTERN } from "./types";

/**
 * 動画IDから YouTube の視聴ページの URL を作る。IDとして正しくなければ null。
 *
 * songs.json の値をそのまま URL に埋めると、`abc&list=...` のような値で
 * 意図しないパラメータを足せてしまう。形を確かめたものだけをリンクにする。
 */
export function youtubeWatchUrl(youtubeId: unknown): string | null {
  if (typeof youtubeId !== "string" || !YOUTUBE_ID_PATTERN.test(youtubeId)) {
    return null;
  }
  return `https://www.youtube.com/watch?v=${youtubeId}`;
}
