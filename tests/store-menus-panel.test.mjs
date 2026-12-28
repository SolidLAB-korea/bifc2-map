import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const require=createRequire(import.meta.url);
const {outputFiles}=buildSync({entryPoints:['./src/components/StoreMenu.tsx'],bundle:true,platform:'node',format:'cjs',write:false,packages:'external',jsx:'automatic'});
const module={exports:{}};new Function('module','exports','require',outputFiles[0].text)(module,module.exports,require);
const {StoreMenuContent,getStoreMenu}=module.exports;
const render=(store,language='ko')=>renderToStaticMarkup(React.createElement(StoreMenuContent,{menu:getStoreMenu(store),language}));
const blue={id:'블루샥-bifc2점-1781951323071',name:'블루샥 BIFC2점',floor:'1F'};
const udon={id:'우동츠지야-1782389725644',name:'우동키노야 BIFC2스퀘어가든점',floor:'2F'};
const taco={id:'the-taco-booth-bifc2-2f-237-238',name:'더타코부스 BIFC2스퀘어가든점',floor:'2F'};
test('branch card shows a confirmed price with source basis, checked date and safe external link',()=>{
 const html=render(blue);assert.match(html,/2,000원/);assert.match(html,/패스오더 주문 가격/);assert.match(html,/2026-12-28/);
 assert.match(html,/전체 메뉴 보기/);assert.match(html,/target="_blank" rel="noopener noreferrer"/);
});
test('brand card labels reference menu and shows no unconfirmed price',()=>{
 const html=render(udon);assert.match(html,/본사 대표 메뉴/);assert.match(html,/마제우동/);assert.doesNotMatch(html,/\d,\d{3}원/);assert.match(html,/지점 가격/);
 assert.match(render(udon,'en'),/Brand menu \(branch availability varies\)/);
});
test('link-only fallback clearly directs to external menu and generates no menu item or price',()=>{
 const html=render(taco);assert.match(html,/최신 메뉴와 가격/);assert.match(html,/2001632143\/menu\/list/);assert.doesNotMatch(html,/<ul|\d,\d{3}원/);
});
test('unmatched store has no new menu data',()=>{assert.equal(getStoreMenu({id:'unknown',name:'화장실',floor:'2F'}),undefined);});