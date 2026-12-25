export type PublicEvent = {
  id: string; title: string; startDate: string; endDate: string;
  startTime?: string; endTime?: string; weekdays?: number[]; scheduleNote?: string; floor: string; venue: string;
  description: string; fee: string; booking: string;
  sourceUrl: string; sourceName: string; verifiedAt: string;
  status: 'confirmed'; visibility: 'public'; storeId?: string;
};
export type EventFeed = { updatedAt: string; events: PublicEvent[]; rejectedCount: number };
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, max = 500): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const date = (value: unknown): value is string => typeof value === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10) === value;
const time = (value: unknown): value is string => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const instant = (value: unknown): value is string => typeof value === 'string' && /^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && date(value.slice(0,10)) && time(value.slice(11,16)) && Number.isFinite(Date.parse(value));
function source(value: unknown): value is string {
  if (!text(value, 2048)) return false;
  try { const url = new URL(value); return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password; } catch { return false; }
}
function parseEvent(raw: unknown): PublicEvent | null {
  if (!isObject(raw) || raw.status !== 'confirmed' || raw.visibility !== 'public') return null;
  const { id,title,startDate,endDate,startTime,endTime,floor,venue,description,fee,booking,sourceUrl,sourceName,verifiedAt,storeId,weekdays,scheduleNote } = raw;
  if (!text(id,100) || !/^[\w-]+$/.test(id) || !text(title,150) || !date(startDate) || !date(endDate) || endDate < startDate || !text(floor,24) || !text(venue,160) || !text(description,500) || !text(fee,100) || !text(booking,100) || !source(sourceUrl) || !text(sourceName,150) || !instant(verifiedAt)) return null;
  if ((startTime !== undefined && !time(startTime)) || (endTime !== undefined && !time(endTime)) || (startDate === endDate && startTime && endTime && endTime <= startTime)) return null;
  if (weekdays !== undefined && (!Array.isArray(weekdays) || weekdays.length === 0 || weekdays.length > 7 || !weekdays.every(d => Number.isInteger(d) && d >= 1 && d <= 7))) return null;
  if (scheduleNote !== undefined && !text(scheduleNote,180)) return null;
  if (storeId !== undefined && (!text(storeId,200) || /[\x00-\x1f]/.test(storeId))) return null;
  return {id,title,startDate,endDate,startTime,endTime,floor,venue,description,fee,booking,sourceUrl,sourceName,verifiedAt,status:'confirmed',visibility:'public',storeId,weekdays:weekdays as number[]|undefined,scheduleNote};
}
export function parseEventFeed(raw: unknown): EventFeed {
  if (!isObject(raw) || !instant(raw.updatedAt) || !Array.isArray(raw.events)) throw new Error('Invalid event feed');
  const events: PublicEvent[] = []; const ids = new Set<string>(); const signatures = new Set<string>(); let rejectedCount = 0;
  for (const value of raw.events) {
    const item = parseEvent(value);
    const signature = item && [item.title,item.venue,item.floor,item.startDate,item.endDate,item.startTime??'',item.endTime??''].map(s=>s.trim().normalize('NFKC').toLowerCase()).join('|');
    if (!item || !signature || ids.has(item.id) || signatures.has(signature)) { rejectedCount++; continue; }
    ids.add(item.id); signatures.add(signature); events.push(item);
  }
  return { updatedAt: raw.updatedAt, events, rejectedCount };
}
export function seoulNow(now = new Date()) {
  const values = Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
  return { day: `${values.year}-${values.month}-${values.day}`, minute: `${values.hour}:${values.minute}` };
}
export function groupVisibleEvents(events: PublicEvent[],now = new Date()) {
  const {day,minute}=seoulNow(now);
  const today: PublicEvent[] = [], upcoming: PublicEvent[] = [];
  const nextDate = (e: PublicEvent): string|null => {
    if(e.status !== 'confirmed' || e.visibility !== 'public' || e.endDate<day) return null;
    if(!e.weekdays) return e.endDate===day && e.endTime && e.endTime<=minute ? null : (e.startDate>day?e.startDate:day);
    const start=e.startDate>day?e.startDate:day;
    const candidate=new Date(start+'T00:00:00Z');
    for(let n=0;n<8;n++,candidate.setUTCDate(candidate.getUTCDate()+1)) {
      const date=candidate.toISOString().slice(0,10), dow=candidate.getUTCDay()||7;
      if(date>e.endDate)return null;
      if(e.weekdays.includes(dow) && !(date===day && e.endTime && e.endTime<=minute))return date;
    }
    return null;
  };
  const active=events.map(item=>({item,next:nextDate(item)})).filter(x=>x.next!==null);
  active.sort((a,b)=>a.next!.localeCompare(b.next!)||(a.item.startTime??'').localeCompare(b.item.startTime??'')||a.item.id.localeCompare(b.item.id));
  for (const {item,next} of active) (next===day ? today : upcoming).push(item);
  return {today,upcoming};
}
export function eventMapPath(event: Pick<PublicEvent,'floor'|'storeId'>): string | null {
  if (!['1F','2F','3F'].includes(event.floor)) return null;
  const params = new URLSearchParams({floor:event.floor});
  if (event.storeId) params.set('store', event.storeId);
  return '/?'+params.toString();
}
