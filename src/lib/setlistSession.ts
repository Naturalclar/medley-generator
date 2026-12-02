/**
 * 生成したセトリの保存と復元。
 *
 * リロードや端末の持ち替えでセトリが消えないよう、曲 id の並びと生成日時だけを
 * localStorage に残す。曲そのものは持たない(曲プールが正なので、id から引き直す)。
 */
import type { Song } from "./types";

export const SETLIST_STORAGE_KEY = "medley-generator:setlist:v1";

export interface SetlistSession {
  /** セトリの曲 id。並び順どおり。 */
  ids: string[];
  /** 生成日時(ISO 8601)。生成前に保存された場合は null。 */
  date: string | null;
}

/**
 * 保存データを検証して返す。形が違えば throw する。
 *
 * 壊れたデータを空として扱うと、次の自動保存で元データを上書きしてしまう。
 * 呼び出し側が「読めなかった」と区別できるよう、黙って空を返さない。
 */
export function parseSetlistSession(raw: string): SetlistSession {
  const session: unknown = JSON.parse(raw);
  if (
    !session ||
    typeof session !== "object" ||
    !("ids" in session) ||
    !("date" in session)
  ) {
    throw new Error("invalid");
  }
  const { ids, date } = session;
  if (
    date !== null &&
    (typeof date !== "string" || !Number.isFinite(Date.parse(date)))
  ) {
    throw new Error("invalid");
  }
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
    throw new Error("invalid");
  }
  return { ids, date };
}

/**
 * 曲 id の並びを曲プールの曲に引き直す。
 *
 * 曲プールから消えた(id が変わった)曲は setlist から外し、missing に id を返す。
 * 黙って外すと「保存したはずの曲が無い」理由が分からないので、呼び出し側で知らせる。
 */
export function resolveSetlist(
  ids: string[],
  songs: Song[],
): { setlist: Song[]; missing: string[] } {
  const byId = new Map(songs.map((song) => [song.id, song]));
  const setlist: Song[] = [];
  const missing: string[] = [];
  for (const id of ids) {
    const song = byId.get(id);
    if (song) setlist.push(song);
    else missing.push(id);
  }
  return { setlist, missing };
}

/** 保存が無ければ null。壊れていれば throw(parseSetlistSession と同じ)。 */
export function loadSetlistSession(
  storage: Pick<Storage, "getItem">,
): SetlistSession | null {
  const raw = storage.getItem(SETLIST_STORAGE_KEY);
  return raw ? parseSetlistSession(raw) : null;
}

/** 保存できなければ throw する(容量超過・無効化など)。知らせ方は呼び出し側で決める。 */
export function saveSetlistSession(
  storage: Pick<Storage, "setItem">,
  setlist: Song[],
  date: Date | null,
): void {
  const session: SetlistSession = {
    ids: setlist.map((song) => song.id),
    date: date?.toISOString() ?? null,
  };
  storage.setItem(SETLIST_STORAGE_KEY, JSON.stringify(session));
}
