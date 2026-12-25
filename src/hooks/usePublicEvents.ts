import { useEffect, useState } from 'react';
import { parseEventFeed, type EventFeed } from '../utils/publicEvents';
export function usePublicEvents() {
 const [feed,setFeed]=useState<EventFeed|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState(false);
 const [now,setNow]=useState(()=>new Date());
 useEffect(()=>{
   const controller=new AbortController();
   fetch(`${import.meta.env.BASE_URL}events.json`,{cache:'no-store',signal:controller.signal})
    .then(response=>{if(!response.ok)throw new Error('Event feed unavailable');return response.json();})
    .then(data=>{if(!controller.signal.aborted)setFeed(parseEventFeed(data));})
    .catch(()=>{if(!controller.signal.aborted)setError(true);})
    .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
   const sync=()=>setNow(new Date());
   const interval=window.setInterval(sync,30_000);
   window.addEventListener('focus',sync);
   return ()=>{controller.abort();window.clearInterval(interval);window.removeEventListener('focus',sync);};
 },[]);
 return {feed,loading,error,now};
}
