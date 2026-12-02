import type { CopyFeedback } from "../hooks/useCopyFeedback";

interface CopyButtonProps {
  feedback: CopyFeedback;
  /** 画面内で一意なキー。どの値をコピーしたかの区別に使う。 */
  copyKey: string;
  /** コピーする値。 */
  value: string;
  /** ボタンに出す文言。省略すると value をそのまま出す(「詞 ○○」のように飾るときに指定)。 */
  label?: string;
  /** `copy-value` に足すクラス(`code` / `title` / `credit`)。 */
  className?: string;
  title?: string;
}

/**
 * 値をクリックでコピーするボタン。コピー直後は文言を「コピー ✓」に差し替える。
 *
 * 申請ウィザードの項目はこれを使わない。ウィザードは貼り忘れを防ぐために
 * 値を出したまま横に「コピー済み ✓」を残す作りで、表示の仕方が違う。
 */
export default function CopyButton({
  feedback,
  copyKey,
  value,
  label,
  className,
  title,
}: CopyButtonProps) {
  return (
    <button
      className={`copy-value ${className ?? ""}`.trim()}
      title={title}
      onClick={() => void feedback.copy(copyKey, value)}
    >
      {feedback.copiedKey === copyKey ? "コピー ✓" : (label ?? value)}
    </button>
  );
}
