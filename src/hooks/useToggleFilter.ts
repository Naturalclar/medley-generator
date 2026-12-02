import { useCallback, useMemo, useState } from "react";

export interface ToggleFilter<T extends string> {
  /** 選択肢。チップの並び順。 */
  options: readonly T[];
  /** 選択肢ごとの ON / OFF。OFF の選択肢に当たる曲を一覧から外す。 */
  value: Record<T, boolean>;
  /** OFF になっている選択肢(「絞り込み中」の表示用)。options の並び順。 */
  excluded: T[];
  toggle: (option: T) => void;
  /** 1つだけ ON に戻す。 */
  include: (option: T) => void;
  /** すべて ON に戻す。 */
  reset: () => void;
}

function allOn<T extends string>(options: readonly T[]): Record<T, boolean> {
  return Object.fromEntries(options.map((o) => [o, true])) as Record<T, boolean>;
}

/**
 * 「選択肢ごとに ON / OFF を切り替えて一覧を絞る」フィルターの状態。
 *
 * 初期値は全 ON。初期値・切り替え・解除を選択肢の一覧から作るので、フィルターを
 * 1種類足すときに書く場所が1箇所で済む(#379)。
 *
 * `options` はモジュール定数など、描画のたびに作り直されない配列を渡すこと。
 */
export function useToggleFilter<T extends string>(
  options: readonly T[],
): ToggleFilter<T> {
  const [value, setValue] = useState(() => allOn(options));

  const toggle = useCallback(
    (option: T) => setValue((prev) => ({ ...prev, [option]: !prev[option] })),
    [],
  );
  const include = useCallback(
    (option: T) => setValue((prev) => ({ ...prev, [option]: true })),
    [],
  );
  const reset = useCallback(() => setValue(allOn(options)), [options]);
  const excluded = useMemo(
    () => options.filter((o) => !value[o]),
    [options, value],
  );

  return { options, value, excluded, toggle, include, reset };
}
