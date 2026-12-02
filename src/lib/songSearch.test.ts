import { describe, expect, it } from "vitest";
import { matchesSongQuery } from "./songSearch";

const stella = { title: "ステラ", artist: "DECO*27" };
const hatsu = { title: "初", artist: "初星学園" };
const noArtist = { title: "Tell Your World", artist: null };

describe("matchesSongQuery", () => {
  it("空の検索はすべての曲に一致する", () => {
    expect(matchesSongQuery(stella, "")).toBe(true);
    expect(matchesSongQuery(noArtist, "")).toBe(true);
  });

  it("空白だけの検索も空として扱う", () => {
    expect(matchesSongQuery(stella, "  ")).toBe(true);
    expect(matchesSongQuery(stella, "　")).toBe(true);
  });

  it("曲名の一部に一致する", () => {
    expect(matchesSongQuery(stella, "テラ")).toBe(true);
    expect(matchesSongQuery(stella, "ミク")).toBe(false);
  });

  it("アーティストの一部に一致する", () => {
    expect(matchesSongQuery(hatsu, "学園")).toBe(true);
  });

  it("大文字小文字を区別しない", () => {
    expect(matchesSongQuery(stella, "deco")).toBe(true);
    expect(matchesSongQuery(noArtist, "TELL your")).toBe(true);
  });

  it("前後の空白を無視する", () => {
    expect(matchesSongQuery(stella, " ステラ ")).toBe(true);
    expect(matchesSongQuery(stella, "ステラ　")).toBe(true);
  });

  it("曲名とアーティストをまたいだ一致はさせない", () => {
    expect(matchesSongQuery(hatsu, "初 初星")).toBe(false);
  });

  it("アーティストが null の曲は曲名だけで判定する", () => {
    expect(matchesSongQuery(noArtist, "world")).toBe(true);
    expect(matchesSongQuery(noArtist, "null")).toBe(false);
  });
});
