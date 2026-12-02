import type { ToggleFilter } from "../hooks/useToggleFilter";

interface ChipFilterGroupProps<T extends string> {
  legend: string;
  /** `<fieldset>` のクラス(`mastery-chips` など)。 */
  className: string;
  filter: ToggleFilter<T>;
  labels: Record<T, string>;
  /** チップの色分け用クラスの接頭辞。`work-` なら `work-requestable` のようになる。 */
  chipClassPrefix?: string;
}

/** ON / OFF を切り替えるチップを横に並べた、1種類ぶんのフィルター。 */
export default function ChipFilterGroup<T extends string>({
  legend,
  className,
  filter,
  labels,
  chipClassPrefix = "",
}: ChipFilterGroupProps<T>) {
  return (
    <fieldset className={className}>
      <legend>{legend}</legend>
      {filter.options.map((option) => (
        <button
          key={option}
          type="button"
          className={`chip ${chipClassPrefix}${option} ${filter.value[option] ? "on" : "off"}`}
          aria-pressed={filter.value[option]}
          onClick={() => filter.toggle(option)}
        >
          {labels[option]}
        </button>
      ))}
    </fieldset>
  );
}
