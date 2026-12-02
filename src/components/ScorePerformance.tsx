import {useEffect, useRef, useState} from 'react';
import {transposeChord, type Score} from '../lib/scores';
import ScoreBody from './ScoreBody';

/** 演奏ビューを閉じても残す表示設定。曲ごとの移調や再生位置は含めない。 */
export interface PerformanceSettings {
  fontSize: number;
  flats: boolean;
  /** 自動スクロールの速さ(px/秒)。 */
  speed: number;
}

interface ScorePerformanceProps {
  /** 演奏する曲の並び。セトリから開いたときはセトリ全体、単独で開いたときはその1曲。 */
  queue: {id:string;title:string}[];
  /** 開いたときに出す曲の位置。 */
  initialIndex: number;
  scores: Score[];
  settings: PerformanceSettings;
  onSettingsChange: (patch:Partial<PerformanceSettings>) => void;
  onClose: () => void;
}

/**
 * 演奏ビュー。画面全体を覆って譜面を大きく出し、キーやペダルで送る。
 *
 * 開くたびにマウントし直すので、曲の位置・移調・自動スクロールは開くたびに初期化される。
 */
export default function ScorePerformance({queue, initialIndex, scores, settings, onSettingsChange, onClose}: ScorePerformanceProps) {
  const {fontSize, flats, speed} = settings;
  const [index,setIndex] = useState(initialIndex);
  const [transpose,setTranspose] = useState(0);
  const [scrolling,setScrolling] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const current = queue[index];
  const currentScore = scores.find(s=>s.songId===current?.id);
  useEffect(()=> {
    if (!scrolling) return;
    let frame = 0; let previous = 0; let position = viewer.current?.scrollTop ?? 0;
    const tick = (time:number)=>{
      const el=viewer.current;
      if (!el) return;
      if(previous) position += (time-previous)*speed/1000;
      previous=time; el.scrollTop=position;
      if(el.scrollTop + el.clientHeight >= el.scrollHeight-1) {setScrolling(false);return;}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[scrolling,speed]);
  // 開いている間は背面のページをスクロールさせない。
  useEffect(()=> {
    const previous=document.body.style.overflow;document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=previous;};
  },[]);
  // 画面の8割ぶん送る(戻す)。手で送ったら自動スクロールは止める。
  function scrollPage(direction:1|-1) {setScrolling(false);viewer.current?.scrollBy({top:direction*viewer.current.clientHeight*0.8,behavior:'smooth'});}
  function move(delta:number) {setIndex(i=>Math.max(0,Math.min(queue.length-1,i+delta)));setScrolling(false);setTranspose(0);viewer.current?.scrollTo(0,0);}
  useEffect(()=> {
    const handler=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){onClose();return;}
      if(event.key==='Tab'){
        const nodes=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input,a[href],select,textarea');
        if(nodes?.length){const first=nodes[0],last=nodes[nodes.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
        return;
      }
      // 入力欄だけは素通しにする。ボタンは除外しない(開いた直後や操作後にフォーカスがあると、ペダルのページ送りが効かなくなるため)。
      if((event.target as HTMLElement).closest('input,textarea,select'))return;
      if(event.code==='Space'){event.preventDefault();setScrolling(s=>!s);}
      if(event.key==='ArrowRight'){event.preventDefault();move(1);}
      if(event.key==='ArrowLeft'){event.preventDefault();move(-1);}
      if(event.key==='PageDown'||event.key==='PageUp'){event.preventDefault();scrollPage(event.key==='PageDown'?1:-1);}
    };
    // Space はボタンの上だと keyup で「押した」扱いになる。演奏ビューでは自動スクロールの切り替えに使うので止める。
    const keyup=(event:KeyboardEvent)=>{if(event.code==='Space'&&(event.target as HTMLElement).closest('button'))event.preventDefault();};
    window.addEventListener('keydown',handler);window.addEventListener('keyup',keyup);
    return ()=>{window.removeEventListener('keydown',handler);window.removeEventListener('keyup',keyup);};
  });
  return <div className="score-performance" ref={dialog} role="dialog" aria-modal="true" aria-label="演奏ビュー">
    <header><h2>{current?.title ?? '曲がありません'}</h2><p>{index+1} / {queue.length}曲　次：{queue[index+1]?.title??'最後の曲'}　キー {currentScore?.key ? transposeChord(currentScore.key,transpose,flats) : '未指定'}　カポ {currentScore?.capo ?? 0}　移調 {transpose>0?'+':''}{transpose}</p>
    <div className="score-toolbar"><button type="button" onClick={onClose}>演奏ビューを閉じる</button><button type="button" onClick={()=>move(-1)} disabled={index===0}>前の曲</button><button type="button" onClick={()=>move(1)} disabled={index>=queue.length-1}>次の曲</button>
    <button type="button" onClick={()=>setTranspose(t=>t-1)}>半音下げる</button><button type="button" onClick={()=>setTranspose(t=>t+1)}>半音上げる</button><label><input type="checkbox" checked={flats} onChange={e=>onSettingsChange({flats:e.target.checked})}/>♭表記</label>
    <button type="button" onClick={()=>onSettingsChange({fontSize:Math.max(16,fontSize-2)})}>文字を小さく</button><button type="button" onClick={()=>onSettingsChange({fontSize:Math.min(64,fontSize+2)})}>文字を大きく</button>
    <button type="button" onClick={()=>setScrolling(s=>!s)}>{scrolling?'スクロール停止':'自動スクロール'}</button><label>速度<input type="range" min="5" max="100" value={speed} onChange={e=>onSettingsChange({speed:Number(e.target.value)})}/></label>
    <button type="button" onClick={()=>scrollPage(1)}>ページを送る</button></div></header>
    <div ref={viewer} className="score-scroll" tabIndex={-1} autoFocus style={{fontSize}} onWheel={()=>setScrolling(false)} onTouchStart={()=>setScrolling(false)}>{currentScore?<ScoreBody body={currentScore.body} transpose={transpose} flats={flats}/>:<p>この曲の譜面は未登録です。演奏ビューを閉じて登録してください。</p>}</div>
  </div>;
}
