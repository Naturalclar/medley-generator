/** 鍵盤のマーク。装飾なので読み上げからは外す。 */
function KeyboardMark() {
  return (
    <svg className="keyboard-mark" viewBox="0 0 28 24" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="26" height="22" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 1v22M14 1v22M20.5 1v22" stroke="currentColor" />
      <path d="M5.5 1h4v12h-4zM12 1h4v12h-4zM18.5 1h4v12h-4z" fill="currentColor" />
    </svg>
  );
}

/**
 * サイトのヘッダー(ロゴ + サービス名)。
 *
 * 本体・読み込み中・読み込み失敗の3画面で同じものを出す。サービス名やロゴを
 * 変えるときに、読み込み中の画面だけ古いまま残らないよう1箇所にまとめている(#376)。
 */
export default function AppHeader({ subtitle }: { subtitle?: string }) {
  return (
    <header>
      <h1>
        <KeyboardMark />
        まきゃりく
      </h1>
      {subtitle && <p className="subtitle">{subtitle}</p>}
    </header>
  );
}
