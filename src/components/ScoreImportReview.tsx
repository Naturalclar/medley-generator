import type {Score, ScoreBackup} from '../lib/scores';

interface ScoreImportReviewProps {
  /** 読み込んだバックアップ。まだ保存には反映していない。 */
  pending: ScoreBackup;
  /** この端末に保存済みの譜面。同じ曲IDの有無を見分けるのに使う。 */
  scores: Score[];
  /** 同じ曲IDの譜面を置き換えるかどうか(曲ID → 置き換える)。 */
  choices: Record<string,boolean>;
  onChoice: (songId:string, replace:boolean) => void;
  onApply: () => void;
  onCancel: () => void;
}

/**
 * 譜面JSONを取り込む前の確認。
 *
 * 新しい曲IDの譜面はそのまま追加し、同じ曲IDのものは選んだ譜面だけ置き換える。
 * 何が起きるかを件数で見せてから、利用者に確定させる。
 */
export default function ScoreImportReview({pending, scores, choices, onChoice, onApply, onCancel}: ScoreImportReviewProps) {
  const saved = (score:Score) => scores.some(old=>old.songId===score.songId);
  const conflicts = pending.scores.filter(saved);
  return <div className="score-import-review"><h3>JSON取り込みの確認</h3><p>{pending.setlistIds ? `セトリ${pending.setlistIds.length}曲も取り込みます。` : 'セトリは変更しません。'}</p>
    <p>追加 {pending.scores.length-conflicts.length}件／同じID {conflicts.length}件。同じIDは選択した譜面だけ置き換えます。端末の表示設定は変更しません。</p>
    {conflicts.map(s=><label key={s.songId}><input type="checkbox" checked={choices[s.songId] === true} onChange={e=>onChoice(s.songId,e.target.checked)}/>{s.title}を取り込む（本文を置き換え）</label>)}
    <button type="button" onClick={onApply}>確認して取り込む</button><button type="button" onClick={onCancel}>キャンセル</button></div>;
}
