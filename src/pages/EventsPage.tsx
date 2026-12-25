import { useEffect, useRef } from 'react';
import PublicEventsPanel from '../components/PublicEventsPanel';
import { usePublicEvents } from '../hooks/usePublicEvents';
import { useI18n } from '../i18n';

export default function EventsPage({onClose}:{onClose:()=>void}) {
 const {language}=useI18n();
 const state=usePublicEvents();
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
   const dialog=ref.current;
   if(!dialog)return;
   const priorOverflow=document.body.style.overflow;
   const previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;
   dialog.showModal();
   document.body.style.overflow='hidden';
   return ()=>{
     if(dialog.open)dialog.close();
     document.body.style.overflow=priorOverflow;
     previousFocus?.focus({preventScroll:true});
   };
 },[]);
 return <dialog ref={ref} aria-label={language==='ko'?'BIFC2 행사 소식':'BIFC2 Event News'}
   onCancel={e=>{e.preventDefault();onClose();}}
   onClick={e=>{if(e.target===e.currentTarget)onClose();}}
   className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-black/45 sm:inset-0 sm:m-auto sm:max-h-[85dvh] sm:w-[92%] sm:max-w-2xl sm:rounded-2xl">
   <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2">
     <p className="text-xs font-semibold text-slate-500">{language==='ko'?'행사명을 누르면 상세 정보가 펼쳐집니다.':'Select an event to see details.'}</p>
     <button type="button" autoFocus onClick={onClose} aria-label={language==='ko'?'행사 소식 닫기':'Close event news'} className="min-h-10 min-w-10 rounded-lg border border-slate-200 text-xl font-bold text-primary">×</button>
   </div>
   <div className="p-3 sm:p-4"><PublicEventsPanel language={language} {...state}/></div>
 </dialog>;
}
