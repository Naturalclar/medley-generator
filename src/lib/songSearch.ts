import type { Song } from "./types";

/**
 * 曲名・アーティストでの検索に曲が一致するか。
 *
 * 曲プールの一覧と、譜面を編集する曲の検索の両方で使う。別々に書くと
 * 空白の扱いなどが食い違い、同じ入力で結果が変わってしまう(#382)。
 *
 * - 前後の空白は無視する(末尾に空白が入っただけで0件にしない)
 * - 大文字小文字は区別しない
 * - 曲名とアーティストは別々に見る(両方をまたいだ一致はさせない)
 * - 空の検索はすべての曲に一致する
 */
export function matchesSongQuery(
  song: Pick<Song, "title" | "artist">,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (q === "") return true;
  return (
    song.title.toLowerCase().includes(q) ||
    (song.artist?.toLowerCase().includes(q) ?? false)
  );
}
