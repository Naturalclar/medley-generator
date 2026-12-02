import { useCallback, useEffect, useRef, useState } from "react";

/**
 * クリップボードに書く。書けたら true。
 *
 * 権限が無い・非セキュアコンテキストなどで失敗しても例外は投げない。呼び出し側は
 * 戻り値を見て「コピー済み」の表示を出すかどうかだけ決めればよい(書けていないのに
 * 「コピー ✓」と出すのが一番まずい)。
 */
export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export interface CopyFeedback {
  /** 直前にコピーした値のキー。表示を戻したあとは null。 */
  copiedKey: string | null;
  copy: (key: string, value: string) => Promise<void>;
}

/**
 * 「クリックでコピーして、しばらく『コピー ✓』と出す」ための状態。
 *
 * 1つの画面に並ぶ複数の値で共有する。どの値をコピーしたかは key で区別し、
 * 別の値をコピーしたら前の表示はすぐ戻る。
 */
export function useCopyFeedback(resetMs = 1500): CopyFeedback {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = useCallback(
    async (key: string, value: string) => {
      if (!(await copyText(value))) return;
      clearTimeout(timer.current);
      setCopiedKey(key);
      timer.current = setTimeout(() => setCopiedKey(null), resetMs);
    },
    [resetMs],
  );

  return { copiedKey, copy };
}
