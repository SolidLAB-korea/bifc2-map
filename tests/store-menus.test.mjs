import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const utilUrl = new URL('../src/utils/storeMenus.ts', import.meta.url);
const util = async () => {
  assert.equal(existsSync(utilUrl), true, 'store menu validation module must exist');
  return import(utilUrl.href);
};
const store = {id:'store-1', name:'테스트 매장', floor:'2F'};
const base = {storeId:store.id,storeName:store.name,floor:store.floor,verifiedAt:'2026-12-28',menuUrl:'https://example.com/menu',menuSourceName:'공식 지점 메뉴'};
const brand = {sourceName:'본사 메뉴',sourceUrl:'https://example.com/brand',scope:'brand',items:[{name:'우동',nameEn:'Udon',priceKrw:8000}]};
test('link-only record and identity match are allowed, wrong name/floor or unknown id fail closed', async()=>{
  const {parseStoreMenus,findStoreMenu}=await util();
  const items=parseStoreMenus({menus:[base]});
  assert.equal(items.length,1);
  assert.equal(findStoreMenu(items,store)?.menuUrl,base.menuUrl);
  assert.equal(findStoreMenu(items,{...store,name:'다른 매장'}),undefined);
  assert.equal(findStoreMenu(items,{...store,floor:'3F'}),undefined);
  assert.equal(findStoreMenu(items,{...store,id:'missing'}),undefined);
});
test('duplicate stores, unsafe schemes, credentials, invalid dates and invalid floors are rejected',async()=>{
  const {parseStoreMenus}=await util();
  assert.equal(parseStoreMenus({menus:[base,base,{...base,storeId:'bad1',menuUrl:'javascript:alert(1)'},{...base,storeId:'bad2',menuUrl:'https://user:pass@example.com/menu'},{...base,storeId:'bad3',verifiedAt:'2026-02-30'},{...base,storeId:'bad4',floor:'22F'}]}).length,1);
  assert.equal(parseStoreMenus({menus:null}).length,0);
});
test('brand reference price is suppressed; merchant order price is only accepted with explicit basis',async()=>{
 const {parseStoreMenus}=await util();
 const item=parseStoreMenus({menus:[{...base,summary:brand}]})[0];
 assert.deepEqual(item.summary.items,[{name:'우동',nameEn:'Udon'}]);
 const branch={...brand,scope:'branch',priceBasis:'해당 지점 주문가'};
 assert.equal(parseStoreMenus({menus:[{...base,summary:branch}]})[0].summary.items[0].priceKrw,8000);
 assert.equal(parseStoreMenus({menus:[{...base,summary:{...branch,priceBasis:undefined}}]})[0].summary.items[0].priceKrw,undefined);
});
test('invalid summary links do not create an unsafe source, menu list is at most five factual items',async()=>{
 const {parseStoreMenus}=await util();
 const invalid=parseStoreMenus({menus:[{...base,summary:{...brand,sourceUrl:'http://example.com'}}]})[0];
 assert.equal(invalid.summary,undefined);
 const items=Array.from({length:7},(_,i)=>({name:'메뉴'+i}));
 assert.equal(parseStoreMenus({menus:[{...base,summary:{...brand,items}}]})[0].summary.items.length,5);
});
test('actual curated records all validate and price data only has branch scope',async()=>{
 const {parseStoreMenus}=await util();
 const raw=JSON.parse(readFileSync(new URL('../src/data/storeMenus.json',import.meta.url),'utf8'));
 const rows=parseStoreMenus(raw);
 assert.equal(rows.length,raw.menus.length);
 assert.ok(rows.length>=10);
 assert.ok(rows.every(r=>r.menuUrl.startsWith('https://')));
 assert.ok(rows.every(r=>r.summary?.items.every(i=>i.priceKrw===undefined||r.summary.scope==='branch'&&r.summary.priceBasis)||!r.summary));
 assert.match(readFileSync(new URL('../src/pages/HomePage.tsx',import.meta.url),'utf8'),/<StoreMenu store=\{selectedStore\}/);
 assert.match(readFileSync(new URL('../src/pages/StoreDetailPage.tsx',import.meta.url),'utf8'),/<StoreMenu store=\{store\}/);
});