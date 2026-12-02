import { describe, expect, it } from "vitest";
import {
  loadSetlistSession,
  parseSetlistSession,
  resolveSetlist,
  saveSetlistSession,
  SETLIST_STORAGE_KEY,
} from "./setlistSession";
import type { Song } from "./types";

function song(id: string): Song {
  return {
    id,
    title: id,
    artist: null,
    lyricist: null,
    composer: null,
    bpm: null,
    mastery: "ready",
    youtubeId: null,
    jasracCode: null,
    nextoneCode: null,
    workCodeNotFound: false,
    tags: [],
    memo: "",
  };
}

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe("parseSetlistSession", () => {
  it("id の並びと日時を返す", () => {
    const raw = JSON.stringify({ ids: ["a", "b"], date: "2026-11-04T12:00:00.000Z" });
    expect(parseSetlistSession(raw)).toEqual({
      ids: ["a", "b"],
      date: "2026-11-04T12:00:00.000Z",
    });
  });

  it("日時が null(生成前の保存)を受け付ける", () => {
    expect(parseSetlistSession('{"ids":[],"date":null}')).toEqual({ ids: [], date: null });
  });

  it.each([
    ["JSON でない", "{"],
    ["null", "null"],
    ["配列", "[]"],
    ["ids が無い", '{"date":null}'],
    ["date が無い", '{"ids":[]}'],
    ["ids が配列でない", '{"ids":"a","date":null}'],
    ["ids に文字列以外が混ざる", '{"ids":["a",1],"date":null}'],
    ["date が日時として読めない", '{"ids":[],"date":"きのう"}'],
    ["date が数値", '{"ids":[],"date":0}'],
  ])("%s なら throw する", (_name, raw) => {
    expect(() => parseSetlistSession(raw)).toThrow();
  });
});

describe("resolveSetlist", () => {
  const pool = [song("a"), song("b"), song("c")];

  it("保存した並び順のまま曲に引き直す", () => {
    const { setlist, missing } = resolveSetlist(["c", "a"], pool);
    expect(setlist.map((s) => s.id)).toEqual(["c", "a"]);
    expect(missing).toEqual([]);
  });

  it("曲プールに無い id は外して missing に返す", () => {
    const { setlist, missing } = resolveSetlist(["a", "gone", "b", "renamed"], pool);
    expect(setlist.map((s) => s.id)).toEqual(["a", "b"]);
    expect(missing).toEqual(["gone", "renamed"]);
  });

  it("空のセトリはそのまま空", () => {
    expect(resolveSetlist([], pool)).toEqual({ setlist: [], missing: [] });
  });
});

describe("loadSetlistSession / saveSetlistSession", () => {
  it("保存が無ければ null", () => {
    expect(loadSetlistSession(memoryStorage())).toBeNull();
  });

  it("保存したものを読み戻せる", () => {
    const storage = memoryStorage();
    const date = new Date("2026-11-04T12:00:00.000Z");
    saveSetlistSession(storage, [song("b"), song("a")], date);
    expect(loadSetlistSession(storage)).toEqual({
      ids: ["b", "a"],
      date: "2026-11-04T12:00:00.000Z",
    });
  });

  it("生成前(日時なし)は date: null で保存する", () => {
    const storage = memoryStorage();
    saveSetlistSession(storage, [], null);
    expect(JSON.parse(storage.data.get(SETLIST_STORAGE_KEY) ?? "")).toEqual({
      ids: [],
      date: null,
    });
  });

  it("壊れた保存データは throw する(空として扱わない)", () => {
    const storage = memoryStorage({ [SETLIST_STORAGE_KEY]: "{broken" });
    expect(() => loadSetlistSession(storage)).toThrow();
  });
});
