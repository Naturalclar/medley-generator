import {parseChordPro, transposeChord} from '../lib/scores';

/** ChordPro の本文を、コードを歌詞の上に載せた形で描く。編集欄のプレビューと演奏ビューで使う。 */
export default function ScoreBody({body, transpose = 0, flats = false}: {body:string; transpose?:number; flats?:boolean}) {
  return <div className="score-body">{parseChordPro(body).map((line,i) => line.kind === 'section'
    ? <h3 key={i}>{line.text}</h3>
    : <div className="score-line" key={i}>{line.parts.map((part,j) => <span className="score-part" key={j}><span className="score-chord">{part.chord ? transposeChord(part.chord,transpose,flats) : ' '}</span><span>{part.text || ' '}</span></span>)}</div>)}</div>;
}
