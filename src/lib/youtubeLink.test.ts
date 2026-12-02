import { describe, expect, it } from "vitest";
import { youtubeWatchUrl } from "./youtubeLink";

describe("youtubeWatchUrl", () => {
  it("11文字の動画IDから視聴ページの URL を作る", () => {
    expect(youtubeWatchUrl("AL6hWKN0WQo")).toBe(
      "https://www.youtube.com/watch?v=AL6hWKN0WQo",
    );
    expect(youtubeWatchUrl("a_b-c_d-e_f")).toBe(
      "https://www.youtube.com/watch?v=a_b-c_d-e_f",
    );
  });

  it.each([
    ["未登録(null)", null],
    ["未定義", undefined],
    ["空文字", ""],
    ["短い", "abc"],
    ["長い", "AL6hWKN0WQoX"],
    ["パラメータを足そうとする値", "bad&list=injected"],
    ["前後に空白", " AL6hWKN0WQo"],
    ["文字列でない", 12345678901],
  ])("%s は null", (_name, value) => {
    expect(youtubeWatchUrl(value)).toBeNull();
  });
});
