import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { eventMapPath, groupVisibleEvents, type EventFeed, type PublicEvent } from '../utils/publicEvents';

type Props = { language: 'ko'|'en'; feed: EventFeed|null; loading: boolean; error: boolean; now: Date; summary?: boolean; expanded?: boolean; onCollapse?: ()=>void; onEventSelect?: (event:PublicEvent)=>void; onMenuClose?:()=>void };
const copy = {
 ko:{short:'행사 소식',floorFilter:'층별 행사 필터',allFloors:'전체 층',emptyToday:'오늘 확인된 행사가 없습니다.',headline:'BIFC2 행사 소식',today:'오늘 행사',upcoming:'예정 행사',empty:'확인된 예정 행사가 없습니다.',error:'행사 정보를 불러오지 못했습니다.',loading:'행사 정보를 확인 중입니다.',more:'전체 행사 보기',source:'공식 공지',when:'일정',where:'장소',fee:'참가비',booking:'예약',map:'지도에서 위치 보기',other:'상층 방문 안내는 공식 공지를 확인하세요.',updated:'게시 데이터 갱신',unknownTime:'시간은 공식 공지 확인',notice:'공식 공개 소식 기준입니다. 변경·취소 여부는 방문 전 원문을 확인하세요.'},
 en:{short:'Events',floorFilter:'Filter by floor',allFloors:'All floors',emptyToday:'No confirmed events today.',headline:'BIFC2 Event News',today:'Today',upcoming:'Upcoming',empty:'No confirmed upcoming events.',error:'Event information could not be loaded.',loading:'Checking event information.',more:'View all events',source:'Official notice',when:'Date',where:'Venue',fee:'Admission',booking:'Booking',map:'View on the map',other:'See the official notice for access to this floor.',updated:'Feed updated',unknownTime:'See official notice for hours',notice:'Based on verified public announcements. Check the original notice for changes before visiting.'}
} as const;
export function EventDetail({event,language}:{event:PublicEvent;language:'ko'|'en'}) {
 const c=copy[language], href=eventMapPath(event);
 const dates=event.startDate===event.endDate?event.startDate:`${event.startDate} ~ ${event.endDate}`;
 const times=event.startTime||event.endTime?`${event.startTime??'?'} ~ ${event.endTime??'?'} (KST)`:c.unknownTime;
 return <article className="px-3 pb-3 pt-2 sm:px-4">
   <p className="text-xs font-bold text-primary">{event.floor} · {event.venue}</p>
   <p className="mt-1 break-words text-sm leading-relaxed text-slate-600">{event.description}</p>
   <dl className="mt-3 space-y-1 text-sm text-slate-700">
     <div className="flex gap-2"><dt className="font-bold shrink-0">{c.when}</dt><dd>{dates} · {times}{event.scheduleNote && <span className="block text-xs text-slate-500">{event.scheduleNote}</span>}</dd></div>
     <div className="flex gap-2"><dt className="font-bold shrink-0">{c.fee}</dt><dd>{event.fee}</dd></div>
     <div className="flex gap-2"><dt className="font-bold shrink-0">{c.booking}</dt><dd>{event.booking}</dd></div>
   </dl>
   <div className="mt-3 flex flex-wrap items-center gap-2">
     <a className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-3 text-sm font-bold text-primary" href={event.sourceUrl} target="_blank" rel="noopener noreferrer">{c.source} · {event.sourceName}</a>
     {href ? <Link className="inline-flex min-h-11 items-center rounded-lg bg-primary px-3 text-sm font-bold text-white" to={href}>{c.map}</Link> : <p className="text-xs text-slate-500">{c.other}</p>}
   </div>
 </article>;
}
function EventRow({event,onSelect}:{event:PublicEvent;onSelect?:(event:PublicEvent)=>void}) {
 const dates=event.startDate===event.endDate?event.startDate:`${event.startDate} ~ ${event.endDate}`;
 return <button type="button" aria-haspopup="dialog" onClick={()=>onSelect?.(event)}
  className="flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-primary sm:px-4">
   <span className="min-w-0"><span className="block break-words text-sm font-black text-primary sm:text-base">{event.title}</span>
     <span className="mt-1 block text-xs text-slate-600">{event.floor} · {dates}</span></span>
   <span aria-hidden="true" className="shrink-0 text-primary">→</span>
 </button>;
}
export default function PublicEventsPanel({ language, feed, loading, error, now, summary=false, expanded=false,onCollapse,onEventSelect,onMenuClose }:Props) {
 const c=copy[language];
 const [floor,setFloor]=useState('all');
 const location=useLocation();
 const groups=groupVisibleEvents(feed?.events??[],now);
 const floors=[...new Set([...groups.today,...groups.upcoming].map(e=>e.floor))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const activeFloor=floors.includes(floor)?floor:'all';
 const today=groups.today.filter(e=>activeFloor==='all'||e.floor===activeFloor);
 const upcoming=groups.upcoming.filter(e=>activeFloor==='all'||e.floor===activeFloor);
 const failed=error || (!!feed && feed.rejectedCount>0 && feed.events.length===0);
 const count=today.length+upcoming.length;
 if(summary) return <Link to="/events" state={{eventBackground:location}} aria-expanded={expanded} aria-controls="public-events-menu" onClick={e=>{if(expanded){e.preventDefault();onCollapse?.();}}} aria-label={c.headline} className="flex min-h-10 min-w-0 items-center gap-2 overflow-hidden rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-primary sm:text-sm">
   <span aria-hidden="true" className="shrink-0">📅</span><span className="shrink-0">{c.short}</span>
   <span className="min-w-0 flex-1 truncate text-slate-600" role="status">{loading?c.loading:failed?c.error:`${c.today} ${groups.today.length} · ${c.upcoming} ${groups.upcoming.length}`}</span>
   <span aria-hidden="true" className="shrink-0">{expanded?"⌃":"⌄"}</span>
 </Link>;
 return <section className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-panel sm:p-4" aria-label={c.headline}>
   <div className="flex items-center justify-between gap-2">
     <h2 className="text-base font-black text-primary sm:text-lg">{c.headline}</h2>
     {onMenuClose&&<button type="button" onClick={onMenuClose} aria-label={language==='ko'?'행사 목록 접기':'Collapse event list'} className="min-h-9 min-w-9 rounded-lg border border-slate-200 font-bold text-primary">⌃</button>}
   </div>
   {loading ? <p role="status" className="mt-1 text-sm text-slate-500">{c.loading}</p> : failed ? <p role="status" className="mt-1 text-sm font-semibold text-slate-600">{c.error}</p> : <>
     {floors.length>0 && <label className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-700">
       {c.floorFilter}<select aria-label={c.floorFilter} value={activeFloor} onChange={e=>setFloor(e.target.value)} className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800">
         <option value="all">{c.allFloors}</option>{floors.map(f=><option key={f} value={f}>{f}</option>)}
       </select></label>}
     <div className="mt-2 flex flex-wrap gap-2 text-xs sm:text-sm"><span className="rounded-full bg-primary/10 px-2.5 py-1 font-bold text-primary">{c.today} {today.length}</span><span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">{c.upcoming} {upcoming.length}</span></div>
     {count===0?<p className="mt-2 text-sm text-slate-600">{c.empty}</p>:<>
       <div className="mt-2 space-y-1.5"><h3 className="font-black text-slate-800">{c.today}</h3>{today.length===0?<p className="text-sm text-slate-500">{c.emptyToday}</p>:today.map(e=><EventRow key={e.id} event={e} onSelect={onEventSelect}/>)}</div>
       <div className="mt-2 space-y-1.5"><h3 className="font-black text-slate-800">{c.upcoming}</h3>{upcoming.length===0?<p className="text-sm text-slate-500">{c.empty}</p>:upcoming.map(e=><EventRow key={e.id} event={e} onSelect={onEventSelect}/>)}</div>
     </>}
   </>}
   <div className="mt-2 space-y-1 text-xs leading-relaxed text-slate-500">{feed&&<p>{c.updated}: {new Intl.DateTimeFormat(language==='ko'?'ko-KR':'en-GB',{timeZone:'Asia/Seoul',dateStyle:'medium',timeStyle:'short'}).format(new Date(feed.updatedAt))} KST</p>}<p>{c.notice}</p></div>
 </section>;
}
