import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
const require = createRequire(import.meta.url);
const { outputFiles }=buildSync({entryPoints:['./src/components/PublicEventsPanel.tsx'],bundle:true,platform:'node',format:'cjs',write:false,packages:'external',jsx:'automatic'});
const module={exports:{}};new Function('module','exports','require',outputFiles[0].text)(module,module.exports,require);
const Panel=module.exports.default;
const Detail=module.exports.EventDetail;
const now=new Date('2026-12-25T12:00:00Z');
const demo={id:'demo',title:'검증 마켓',startDate:'2026-12-25',endDate:'2026-12-26',floor:'3F',venue:'BIFC2 3층',description:'테스트 자료',fee:'무료',booking:'현장입장',sourceUrl:'https://example.com/official',sourceName:'공식 공지',verifiedAt:'2026-12-25T10:00:00Z',status:'confirmed',visibility:'public',storeId:'known-store'};
const feed=(events)=>({updatedAt:'2026-12-25T10:00:00Z',events,rejectedCount:0});
const render=(props)=>renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(Panel,{language:'ko',now,loading:false,error:false,summary:false,feed:feed([]),...props})));
test('menu shows title and floor without prematurely showing details',()=>{
 const html=render({feed:feed([demo,{...demo,id:'upper',title:'상층 전시',floor:'22F',storeId:undefined,venue:'BIFC2 f22'}])});
 assert.match(html,/오늘 행사/);assert.match(html,/검증 마켓/);assert.match(html,/22F/);
 assert.doesNotMatch(html,/https:\/\/example\.com\/official|테스트 자료|floor=3F/);
});
test('separate detail renders source and only mapped-floor links',()=>{
 const detail=e=>renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(Detail,{language:'ko',event:e})));
 assert.match(detail(demo),/https:\/\/example\.com\/official/);assert.match(detail(demo),/floor=3F/);
 assert.doesNotMatch(detail({...demo,floor:'22F',storeId:undefined}),/floor=22F/);
});
test('empty and failure are distinct; no fabricated event',()=>{assert.match(render({}),/확인된 예정 행사가 없습니다/);assert.match(render({error:true,feed:null}),/행사 정보를 불러오지 못했습니다/);assert.doesNotMatch(render({error:true,feed:null}),/확인된 예정 행사가 없습니다/);});
test('home summary contains dedicated event route',()=>{assert.match(render({summary:true}),/href="\/events"/);});

test('today empty is distinguished from upcoming; compact summary omits dates',()=>{
 const later={...demo,startDate:'2026-12-26',endDate:'2026-12-30'};
 assert.match(render({feed:feed([later]),language:'en'}),/No confirmed events today/);
 assert.match(render({summary:true,feed:feed([later]),language:'en'}),/Upcoming 1/);
 assert.doesNotMatch(render({summary:true,feed:feed([later])}),/2026-12-26|2026-12-30/);
});

test('full page offers floor filter including 22F; summary has no event cards',()=>{
 const records=[demo,{...demo,id:'upper',floor:'22F',storeId:undefined}];
 const full=render({feed:feed(records),language:'en'});
 assert.match(full,/aria-label="Filter by floor"/);assert.match(full,/value="22F"/);assert.match(full,/value="3F"/);
 const compact=render({summary:true,feed:feed(records),language:'en'});assert.doesNotMatch(compact,/<article|<select|2026-12-25/);
});
test('event list uses detail dialog buttons, not inline expandable cards',()=>{
 const html=render({feed:feed([demo]),onEventSelect:()=>{}});
 assert.match(html,/<button\b[^>]*aria-haspopup="dialog"[^>]*>[\s\S]*?검증 마켓/);
 assert.doesNotMatch(html,/<details|<article|https:\/\/example\.com\/official/);
});
