import type { Mastery, Song, WorkCodeStatus, WorkSociety } from "../lib/types";
import { MASTERY_LABEL, WORK_CODE_STATUS_LABEL } from "../lib/types";

/*
 * 曲に付く小さな表示部品。クラス名の組み立て(`badge ready`、`society jasrac` など)を
 * 呼び出し側が覚えていなくて済むよう、ここにまとめている(#378)。
 * CSS は親セレクタ込みで当てている箇所があるので、出すクラス名は変えないこと。
 */

/** 習熟度(弾ける / 練習中 / 覚えたい)。 */
export function MasteryBadge({ mastery }: { mastery: Mastery }) {
  return <span className={`badge ${mastery}`}>{MASTERY_LABEL[mastery]}</span>;
}

/** 作品コードの管理団体(JASRAC / NexTone)。 */
export function SocietyBadge({ society }: { society: WorkSociety }) {
  return <span className={`society ${society.toLowerCase()}`}>{society}</span>;
}

/** 作品コードの状態(申請可 / 未調査 / 登録なし)。 */
export function WorkStatusBadge({ status }: { status: WorkCodeStatus }) {
  return (
    <span className={`work-status ${status}`}>
      {WORK_CODE_STATUS_LABEL[status]}
    </span>
  );
}

/** 曲名とアーティスト。アーティストが無い曲は曲名だけ出す。 */
export function SongLabel({ song }: { song: Pick<Song, "title" | "artist"> }) {
  return (
    <>
      <span className="title">{song.title}</span>
      {song.artist && <span className="artist">{song.artist}</span>}
    </>
  );
}
