import { useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, X } from 'lucide-react';

type Rect = {left:number;top:number;right:number;bottom:number;width:number;height:number};
type TourStep = {selector:string; title:string;description:string};
const steps:TourStep[] = [
  { selector:'.search-wrap', title:'Find a place', description:'Search for a campus destination, or tap the names and pins on the map.' },
  { selector:'.explore-toggle', title:'Discover somewhere new', description:'Explore Campus suggests places to visit before graduation. You can browse them without writing anything.' },
  { selector:'.cc-wishlist-toggle', title:'Make your own bucket list', description:'Star places you want to visit. They show up here, and disappear from the list once you check them off.' },
  { selector:'.primary-add', title:'Pin the little moments', description:'Double-click anywhere on desktop, or long-press on mobile, to record a memory or simply mark a visit.' },
  { selector:'.cc-floating-nav button:nth-child(2)', title:'Relive the little moments', description:'Your Time Capsule keeps the photos and stories you choose to remember, not plain visit check-ins.' },
];
export const TOUR_STEP_COUNT = steps.length;

export default function GuidedTour({step,onNext,onClose}:{step:number;onNext:()=>void;onClose:()=>void}) {
  const [rect,setRect]=useState<Rect|null>(null);
  const [viewport,setViewport]=useState({w:window.innerWidth,h:window.innerHeight});
  useLayoutEffect(()=>{
    const place=()=>{
      const target=document.querySelector<HTMLElement>(steps[step]?.selector || '');
      const bounds=target?.getBoundingClientRect();
      if (!bounds || bounds.width < 1 || bounds.height < 1) {setRect(null);return;}
      const margin=6;
      const left=Math.max(5,bounds.left-margin),right=Math.min(window.innerWidth-5,bounds.right+margin);
      const top=Math.max(5,bounds.top-margin),bottom=Math.min(window.innerHeight-5,bounds.bottom+margin);
      setRect({left,top,right,bottom,width:right-left,height:bottom-top});
      setViewport({w:window.innerWidth,h:window.innerHeight});
    };
    place(); window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
    return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);};
  },[step]);
  useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose();};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);},[onClose]);
  if(!rect) return null;
  const w=viewport.w,h=viewport.h;
  const cardWidth=Math.min(346,w-24),cardHeight=Math.min(235,h-25),gap=16;
  let cardTop=rect.bottom+gap;
  if(cardTop+cardHeight>h-12) cardTop=rect.top-cardHeight-gap;
  cardTop=Math.max(12,Math.min(cardTop,h-cardHeight-12));
  const cardLeft=Math.max(12,Math.min(rect.left,w-cardWidth-12));
  const panels=[
    {top:0,left:0,width:w,height:rect.top},
    {top:rect.bottom,left:0,width:w,height:h-rect.bottom},
    {top:rect.top,left:0,width:rect.left,height:rect.height},
    {top:rect.top,left:rect.right,width:w-rect.right,height:rect.height},
  ];
  return createPortal(<div className="cc-guided-tour" role="dialog" aria-modal="true" aria-label={`Campus Capsule walkthrough: ${steps[step].title}`}>
    {panels.map((pane,i)=><div className="cc-tour-shade" key={i} style={pane} />)}
    <div className="cc-tour-focus" style={{top:rect.top,left:rect.left,width:rect.width,height:rect.height}} aria-hidden="true" />
    <section className="cc-tour-card" style={{top:cardTop,left:cardLeft,width:cardWidth}}>
      <div className="cc-tour-head"><span>QUICK TOUR · {step+1} OF {TOUR_STEP_COUNT}</span><button onClick={onClose} aria-label="Close tutorial"><X size={17}/></button></div>
      <h2>{steps[step].title}</h2><p>{steps[step].description}</p>
      <div className="cc-tour-actions"><button onClick={onClose}>Skip tour</button><button className="button-primary" onClick={onNext}>{step===TOUR_STEP_COUNT-1?'Done':'Next'} <ArrowRight size={15}/></button></div>
    </section>
  </div>,document.body);
}
