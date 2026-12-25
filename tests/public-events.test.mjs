import test from 'node:test';
import assert from 'node:assert/strict';
import { parseEventFeed, groupVisibleEvents, eventMapPath } from '../src/utils/publicEvents.ts';
const base = { id:'demo-1', title:'테스트 마켓', startDate:'2026-12-26', endDate:'2026-12-27', startTime:'12:00', endTime:'18:00', floor:'3F', venue:'BIFC2 테스트장소', description:'테스트 전용', fee:'미공개', booking:'미공개', sourceUrl:'https://example.com/official', sourceName:'공식 공지', verifiedAt:'2026-12-25T10:00:00Z', status:'confirmed', visibility:'public', storeId:'verified-store' };
const feed = (events) => ({ updatedAt:'2026-12-25T10:00:00Z', events });
const valid = (data) => parseEventFeed(feed(data)).events;
const t = (str) => new Date(str);
test('verified public records only; malformed, private and cancelled excluded',()=>{
  assert.equal(valid([base,{...base,id:'invalid',sourceUrl:'javascript:alert(1)'},{...base,id:'private',visibility:'tenant'},{...base,id:'cancelled',status:'cancelled'},{...base,id:'bad-date',startDate:'2026-02-30'},{...base,id:'bad-time',startTime:'24:30'},{...base,id:'bad-url',sourceUrl:'https://user:pass@example.com/'}]).length,1);
});
test('reject invalid feed envelope, do not present it as a legitimate empty feed',()=>{assert.throws(()=>parseEventFeed({events:[]}));assert.throws(()=>parseEventFeed({updatedAt:'nonsense',events:[]}));assert.throws(()=>parseEventFeed({updatedAt:'2026-12-25T10:00:00Z',events:null}));});
test('Seoul midnight separates today/upcoming and exact end time hides event',()=>{
  const events = valid([base]);
  assert.equal(groupVisibleEvents(events,t('2026-12-25T14:59:59Z')).upcoming.length,1);
  assert.equal(groupVisibleEvents(events,t('2026-12-25T15:00:00Z')).today.length,1);
  assert.equal(groupVisibleEvents(events,t('2026-12-27T09:00:00Z')).today.length,0);
});
test('date-only event stays visible until next day Seoul midnight',()=>{
 const events=valid([{...base,startTime:undefined,endTime:undefined}]);
 assert.equal(groupVisibleEvents(events,t('2026-12-27T14:59:59Z')).today.length,1);
 assert.equal(groupVisibleEvents(events,t('2026-12-27T15:00:00Z')).today.length,0);
});
test('duplicate ids and same event signature are de-duplicated; upcoming sorted',()=>{
 const rows = valid([base,{...base,id:'copy'},{...base,title:'other',id:base.id},{...base,id:'later',title:'뒤 행사',startDate:'2027-01-02',endDate:'2027-01-02'}]);
 assert.equal(rows.length,2);assert.equal(groupVisibleEvents(rows,t('2026-12-25T10:00:00Z')).upcoming[0].id,base.id);
});
test('upper floors never produce a map path; map floors use known store or floor only',()=>{
 assert.equal(eventMapPath(base),'/?floor=3F&store=verified-store');
 assert.equal(eventMapPath({...base,storeId:undefined}), '/?floor=3F');
 assert.equal(eventMapPath({...base,floor:'22F'}),null);
});
test('weekday events show upcoming after closing, exclude weekend and expire at last day closing',()=>{
 const rows=valid([{...base,id:'weekday',startDate:'2026-12-16',endDate:'2026-12-31',startTime:'09:00',endTime:'18:00',weekdays:[1,2,3,4,5],scheduleNote:'평일 운영'}]);
 assert.equal(rows.length,1);assert.equal(groupVisibleEvents(rows,t('2026-12-25T12:00:00Z')).today.length,0);assert.equal(groupVisibleEvents(rows,t('2026-12-25T12:00:00Z')).upcoming.length,1);
 assert.equal(groupVisibleEvents(rows,t('2026-12-26T01:30:00Z')).today.length,0);assert.equal(groupVisibleEvents(rows,t('2026-12-28T01:30:00Z')).today.length,1);assert.equal(groupVisibleEvents(rows,t('2026-12-31T09:00:00Z')).upcoming.length,0);
 assert.equal(valid([{...base,weekdays:[8]}]).length,0);
});
