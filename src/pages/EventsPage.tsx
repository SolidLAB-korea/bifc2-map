import { useEffect, useRef, useState } from 'react';
import PublicEventsPanel, { EventDetail } from '../components/PublicEventsPanel';
import { usePublicEvents } from '../hooks/usePublicEvents';
import { useI18n } from '../i18n';
import { groupVisibleEvents, type PublicEvent } from '../utils/publicEvents';

function EventPopup({event,language,onClose}:{event:PublicEvent;language:'ko'|'en';onClose:()=>void}) {
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
   const dialog=ref.current;
   if(!dialog)return;
   const priorOverflow=document.body.style.overflow;
   const priorFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
   dialog.showModal();
   document.body.style.overflow='hidden';
   return ()=>{
     if(dialog.open)dialog.close();
     document.body.style.overflow=priorOverflow;
     if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});
   };
 },[]);
 return <dialog ref={ref} aria-label={event.title} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}
  className="fixed inset-0 m-auto max-h-[85dvh] w-[92%] max-w-xl overflow-y-auto overscroll-contain rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-black/45">
   <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-white p-3 sm:p-4">
     <h2 className="min-w-0 break-words text-base font-black text-primary sm:text-lg">{event.title}</h2>
     <button autoFocus type="button" onClick={onClose} aria-label={language==='ko'?'행사 상세 닫기':'Close event details'} className="min-h-10 min-w-10 shrink-0 rounded-lg border border-slate-200 text-xl font-bold text-primary">×</button>
   </div>
   <EventDetail event={event} language={language}/>
 </dialog>;
}

export default function EventsPage({open,onClose}:{open:boolean;onClose:()=>void}) {
 const {language}=useI18n();
 const state=usePublicEvents();
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const menuRef=useRef<HTMLDivElement>(null);
 const priorFocus=useRef<HTMLElement|null>(null);
 const groups=groupVisibleEvents(state.feed?.events??[],state.now);
 const selected=open?[...groups.today,...groups.upcoming].find(e=>e.id===selectedId):undefined;
 useEffect(()=>{
   if(open){
     priorFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
     menuRef.current?.scrollIntoView({block:'nearest',behavior:'instant'});
   }else{
     setSelectedId(null);
     if(priorFocus.current?.isConnected)priorFocus.current.focus({preventScroll:true});
     priorFocus.current=null;
   }
 },[open]);
 return <>
   <div id="public-events-menu" ref={menuRef} aria-hidden={!open} inert={!open} className={`grid transition-[grid-template-rows] duration-200 ease-in-out motion-reduce:transition-none ${open?'grid-rows-[1fr]':'grid-rows-[0fr]'}`}>
     <div className="min-h-0 overflow-hidden">
       <div className="app-container pb-2">
         <div className="max-h-[58dvh] overflow-y-auto overscroll-contain rounded-xl">
           <PublicEventsPanel language={language} {...state} onMenuClose={onClose} onEventSelect={e=>setSelectedId(e.id)}/>
         </div>
       </div>
     </div>
   </div>
   {selected&&<EventPopup event={selected} language={language} onClose={()=>setSelectedId(null)}/>}
 </>;
}
