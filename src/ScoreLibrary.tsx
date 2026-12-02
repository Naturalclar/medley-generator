import {useEffect, useRef, useState} from 'react';
import type {Song} from './lib/types';
import {loadScores, MAX_SCORE_LENGTH, SCORE_KEYS, readScoreBackup, safeSourceUrl, saveScores, type Score, type ScoreBackup} from './lib/scores';
import ExternalLink from './components/ExternalLink';
import ScoreBody from './components/ScoreBody';
import ScoreImportReview from './components/ScoreImportReview';
import ScorePerformance, {type PerformanceSettings} from './components/ScorePerformance';
import {importScore} from './lib/scoreImport';
import {matchesSongQuery} from './lib/songSearch';
import './scores.css';

const emptyScore = (song:Song): Score => ({songId:song.id,title:song.title,artist:song.artist ?? '',body:'',sourceUrl:song.utatenUrl ?? '',importedAt:null,updatedAt:new Date().toISOString(),usage:''});
export default function ScoreLibrary({songs, setlist, setlistDate, onRestoreSetlist}:{songs:Song[];setlist:Song[];setlistDate:Date|null;onRestoreSetlist:(ids:string[],date?:string)=>void}) {
  const [scores,setScores] = useState<Score[]>([]);
  const [loaded,setLoaded] = useState(false);
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const [draft,setDraft] = useState<Score|null>(null);
  const [dirty,setDirty] = useState(false);
  const [busy,setBusy] = useState(false);
  const [query,setQuery] = useState('');
  const [pending,setPending] = useState<ScoreBackup|null>(null);
  const [choices,setChoices] = useState<Record<string,boolean>>({});
  // setlist は取り込みでセトリも置き換えたときだけ持つ。applied は取り込み直後のセトリで、
  // その後にセトリが変わっていたら(新しく生成した等)取り消しでは戻さない。
  const [undo,setUndo] = useState<{scores:Score[];setlist?:{ids:string[];date?:string;applied:string[]}}|null>(null);
  const [offline,setOffline] = useState('オフライン準備中');
  // 演奏ビューを開いている間だけ値を持つ。曲の並びは開いた時点のものを使う(途中でセトリを組み直しても演奏中の並びは変えない)。
  const [performing,setPerforming] = useState<{queue:{id:string;title:string}[];index:number}|null>(null);
  // 文字サイズ・♭表記・スクロール速度は、演奏ビューを閉じても次に開くときまで残す。
  const [viewSettings,setViewSettings] = useState<PerformanceSettings>({fontSize:28,flats:false,speed:30});
  const controller = useRef<AbortController|null>(null);
  useEffect(()=> {
    try {setScores(loadScores(localStorage)); setLoaded(true);} catch {setError('保存データを読み込めません。元データを保護するため保存を停止しています。バックアップを確認してください。');}
    return ()=>controller.current?.abort();
  },[]);
  useEffect(()=> {
    if (!dirty) return;
    const handler = (e:BeforeUnloadEvent)=>{e.preventDefault();};
    window.addEventListener('beforeunload',handler);
    return ()=>window.removeEventListener('beforeunload',handler);
  },[dirty]);
  useEffect(()=> {
    let cancelled=false;
    const unavailable=()=>setOffline('オフライン準備ができません。この環境ではオンラインで利用してください。');
    window.addEventListener('score-offline-unavailable',unavailable);
    if(!('serviceWorker' in navigator))unavailable();
    else void navigator.serviceWorker.ready.then(()=>{if(!cancelled)setOffline('オフライン準備済み（保存した譜面を閲覧できます）');});
    return ()=>{cancelled=true;window.removeEventListener('score-offline-unavailable',unavailable);};
  },[]);
  function persist(next:Score[]) {
    if (!loaded) {setError('保存データを読み込めていないため保存できません。');return false;}
    try {saveScores(localStorage,next);setScores(next);setError('');return true;}
    catch(e) {
      // 入力の検証エラー(カポの範囲・URL など)はその文面を出す。容量の案内は保存そのものの失敗のときだけ。
      setError(e instanceof Error && !(e instanceof DOMException) ? e.message : '保存できませんでした。空き容量とブラウザの保存設定を確認し、編集中の本文を退避してください。');
      return false;
    }
  }
  function leaveDraft() {return !dirty || window.confirm('未保存の変更を破棄しますか？');}
  // 譜面を編集欄に開く。進行中の取得は止め、前の譜面に対するエラー・案内は消す。
  function openDraft(score:Score) {
    controller.current?.abort();setBusy(false);
    setDraft(score);setDirty(false);setError('');setNotice('');
  }
  function select(song:Song) {
    if(!leaveDraft()) return;
    openDraft(scores.find(s=>s.songId===song.id) ?? emptyScore(song));
  }
  function edit(patch:Partial<Score>) {setDraft(d=>d?{...d,...patch}:d);setDirty(true);setNotice('');}
  async function retrieve() {
    if(!draft || (dirty && !window.confirm('取得結果で編集中の内容を置き換えますか？保存済みの譜面は変更されません。'))) return;
    controller.current?.abort();const ctrl=new AbortController();controller.current=ctrl;setBusy(true);setError('');
    const songId=draft.songId;
    try {
      const imported=await importScore(draft.sourceUrl,ctrl.signal);
      // キーとカポは本文に付いてくる情報なので、新しい本文に指定が無ければ前の値も消す(本文と食い違わせない)。
      if(ctrl.signal.aborted) return;
      setDraft(d=>d?.songId===songId?{...d,...imported,title:imported.title||d.title,artist:imported.artist||d.artist,key:imported.key,capo:imported.capo}:d);setDirty(true);setNotice('取得結果を確認して「譜面を保存」を押してください。歌詞とコードの別ページ同士は自動結合しません。');
    } catch(e) {if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:'取得に失敗しました。');}
    finally {if(!ctrl.signal.aborted)setBusy(false);}
  }
  function save() {
    if(!draft) return;
    const next={...draft,updatedAt:new Date().toISOString()};
    if(persist([...scores.filter(s=>s.songId!==next.songId),next])) {setDraft(next);setDirty(false);setNotice('この端末に保存しました。別端末へはJSONで移行できます。');}
  }
  function download() {
    const blob = new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),scores,setlistIds:setlist.map(s=>s.id),setlistDate:setlistDate?.toISOString()},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob); const a=document.createElement('a');a.href=url;a.download=`medley-scores-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function readFile(file:File|undefined) {
    if(!file || !leaveDraft()) return;
    try {if(file.size>20_000_000)throw new Error('バックアップは20MB以下にしてください。');setPending(readScoreBackup(await file.text()));setChoices({});setError('');} catch(e) {setError(e instanceof Error?e.message:'読み込めませんでした。');}
  }
  function applyImport() {
    if(!pending || !leaveDraft())return;
    const next=[...scores];
    for(const score of pending.scores) {
      const position=next.findIndex(s=>s.songId===score.songId);
      if(position<0)next.push(score);else if(choices[score.songId] === true)next[position]=score;
    }
    const previous={scores,setlist:pending.setlistIds?{ids:setlist.map(s=>s.id),date:setlistDate?.toISOString(),applied:pending.setlistIds.filter(id=>songs.some(s=>s.id===id))}:undefined};
    if(persist(next)){setUndo(previous);if(pending.setlistIds)onRestoreSetlist(pending.setlistIds,pending.setlistDate);setPending(null);setDraft(null);setDirty(false);setNotice('取り込みました。取り込み前に戻すこともできます。');}
  }
  let sourceHref='';
  try {if(draft?.sourceUrl)sourceHref=safeSourceUrl(draft.sourceUrl).href;}catch{/* Invalid draft URLs are never clickable. */}
  return <section className="score-library">
    <h2>歌詞・コード</h2>
    <p>譜面はこの端末に保存します。Mac・iPad間はJSONで手動移行できます。</p>
    <p role="status">{offline}</p>
    {error && <p role="alert" className="score-error">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    <div className="score-toolbar">
      <button type="button" onClick={download} disabled={!loaded}>譜面JSONを書き出す</button>
      <label>譜面JSONを読み込む<input type="file" accept=".json,application/json" onChange={e=>{void readFile(e.target.files?.[0]);e.target.value='';}}/></label>
      {undo && <button type="button" onClick={()=>{if(leaveDraft() && persist(undo.scores)){const unchanged=!!undo.setlist&&undo.setlist.applied.join('\n')===setlist.map(s=>s.id).join('\n');if(undo.setlist&&unchanged)onRestoreSetlist(undo.setlist.ids,undo.setlist.date);setUndo(null);setDraft(null);setDirty(false);setNotice(undo.setlist&&!unchanged?'譜面を取り込み前に戻しました。セトリは取り込み後に変更されていたため、そのままにしています。':'取り込み前に戻しました。');}}}>取り込み前に戻す</button>}
    </div>
    {pending && <ScoreImportReview pending={pending} scores={scores} choices={choices} onChoice={(songId,replace)=>setChoices(c=>({...c,[songId]:replace}))} onApply={applyImport} onCancel={()=>setPending(null)}/>}
    <label>譜面を編集する曲を検索<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="曲名・アーティスト"/></label>
    <div className="score-song-list">{songs.filter(s=>matchesSongQuery(s,query)).map(song=><button type="button" key={song.id} aria-pressed={draft?.songId===song.id} onClick={()=>select(song)}>{song.title} <small>{scores.some(s=>s.songId===song.id)?'登録済み':'未登録'}</small></button>)}</div>
    {scores.filter(score=>!songs.some(song=>song.id===score.songId)).map(score=><button type="button" key={score.songId} onClick={()=>{if(leaveDraft())openDraft(score);}}>{score.title}（曲プール外の譜面）</button>)}
    {draft && <div className="score-editor">
      <h3>{draft.title} — 譜面編集{dirty?'（未保存）':''}</h3>
      <label>取り込み元URL<input type="url" value={draft.sourceUrl} disabled={busy} onChange={e=>edit({sourceUrl:e.target.value})} placeholder="UtaTen・ChordWikiの楽曲ページURL"/></label>
      {draft.importedAt && <p>取得日時：{new Date(draft.importedAt).toLocaleString('ja-JP')}</p>}
      <div className="score-toolbar"><button type="button" onClick={()=>void retrieve()} disabled={busy}>{busy?'取得中…':'URLから取り込む'}</button>{busy&&<button type="button" onClick={()=>{controller.current?.abort();setBusy(false);}}>取得を中止</button>}{sourceHref&&<ExternalLink href={sourceHref}>元ページを開く</ExternalLink>}</div>
      <p className="hint">取り込み元の取得・保存に対応した環境で利用できます。自分で入力する場合も、利用できる歌詞・譜面を登録してください。</p>
      <label>譜面タイトル<input value={draft.title} onChange={e=>edit({title:e.target.value})}/></label>
      <label>譜面アーティスト<input value={draft.artist} onChange={e=>edit({artist:e.target.value})}/></label>
      <div className="score-toolbar"><label>譜面記載キー<select value={draft.key??''} onChange={e=>edit({key:e.target.value})}><option value="">未指定</option>{SCORE_KEYS.map(key=><option key={key}>{key}</option>)}</select></label><label>譜面記載カポ<input type="number" min="0" max="12" value={draft.capo??0} onChange={e=>edit({capo:Number(e.target.value)})}/></label></div>
      <label>出典・利用条件<input value={draft.usage} onChange={e=>edit({usage:e.target.value})}/></label>
      <div className="score-editor-columns"><label>歌詞・コード（ChordPro）<textarea rows={16} maxLength={MAX_SCORE_LENGTH} value={draft.body} onChange={e=>edit({body:e.target.value})} placeholder={'{c: サビ}\n[C]自作の歌詞[G]を入力'}/></label><div><h4>プレビュー</h4><ScoreBody body={draft.body}/></div></div>
      <div className="score-toolbar"><button type="button" onClick={save} disabled={!loaded||busy}>譜面を保存</button><button type="button" disabled={!scores.some(s=>s.songId===draft.songId)} onClick={()=>{if(window.confirm('この端末の譜面を削除しますか？曲データは残ります。') && persist(scores.filter(s=>s.songId!==draft.songId))){setDraft(null);setDirty(false);}}}>譜面を削除</button>
      <button type="button" disabled={!loaded} onClick={()=>{if(!leaveDraft())return;const nextQueue=setlist.some(s=>s.id===draft.songId)?setlist:[{id:draft.songId,title:draft.title}];setPerforming({queue:nextQueue,index:Math.max(0,nextQueue.findIndex(s=>s.id===draft.songId))});}}>保存した譜面で演奏する</button></div>
    </div>}
    {performing && <ScorePerformance queue={performing.queue} initialIndex={performing.index} scores={scores} settings={viewSettings} onSettingsChange={patch=>setViewSettings(v=>({...v,...patch}))} onClose={()=>setPerforming(null)}/>}
  </section>;
}
