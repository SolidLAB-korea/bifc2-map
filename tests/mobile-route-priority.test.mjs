import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
const require=createRequire(import.meta.url);
const {outputFiles}=buildSync({
 stdin:{contents:"export {default as MobileMapExplorer} from './src/components/MobileMapExplorer'; export {I18nProvider} from './src/i18n';",resolveDir:process.cwd(),loader:'ts'},
 bundle:true, platform:'node', format:'cjs', write:false, packages:'external', jsx:'automatic',
 define:{'import.meta.env':JSON.stringify({BASE_URL:'/'})}
});
const module={exports:{}}; new Function('module','exports','require',outputFiles[0].text)(module,module.exports,require);
const {MobileMapExplorer,I18nProvider}=module.exports;
const store={id:'sample',name:'Example Store with a very long name',category:'카페',floor:'2F',location:'240호',hours:'',phone:'',description:'',keywords:[],x:75,y:80};
const props={floor:'2F',stores:[store],results:[store],selectedStore:store,query:'',selectedCategory:'전체',routePoints:[{x:35,y:49},{x:75,y:80}],routeInstruction:'A long instruction should not cover the route.',isLoading:false,onQueryChange(){},onCategoryChange(){},onFloorChange(){},onStoreSelect(){},onStoreClear(){}};
globalThis.window={localStorage:{getItem(){return null;},setItem(){}}};
const render=(p)=>renderToStaticMarkup(React.createElement(MemoryRouter,null,React.createElement(I18nProvider,null,React.createElement(MobileMapExplorer,p))));
test('selected store renders the route and the complete information automatically below the map',()=>{
 const html=render(props);
 assert.match(html,/<polyline[^>]+points="35,49 75,80"/);
 assert.match(html,/data-mobile-route-panel="true"/);
 assert.match(html,/Example Store with a very long name/);
 assert.match(html,/aria-label="경로 닫기"/);
 assert.match(html,/href="\/stores\/sample"/);
 assert.match(html,/A long instruction should not cover the route./);
 assert.match(html,/240호/);
 assert.ok(html.indexOf('data-mobile-map-canvas') < html.indexOf('data-mobile-route-panel'));
});
test('map viewport is a flex-contained region rather than a sheet-covered absolute overlay',()=>{
 const html=render(props);
 assert.match(html,/data-mobile-map-viewport="true"/);
 assert.match(html,/width:100%;aspect-ratio:1382 \/ 1138/);
 assert.doesNotMatch(html,/100cqh|container-type:size/);
 assert.match(html,/data-mobile-map-sheet="true"/);
 assert.doesNotMatch(html,/absolute inset-x-0 bottom-0/);
 const home=readFileSync(new URL('../src/pages/HomePage.tsx',import.meta.url),'utf8');
 assert.match(home,/selectedStore \? "" : "h-\[calc\(100dvh-11.5rem\)\]"/);
});
test('unselected store keeps the existing search result control without a route-clear bar',()=>{
 const html=render({...props,selectedStore:null,routePoints:undefined});
 assert.doesNotMatch(html,/data-mobile-route-panel="true"|<polyline/);
 assert.match(html,/aria-expanded="false"/);
});

test('mobile route selection, floor change, and explicit clear discard stale route deep link only',()=>{
 const source=readFileSync(new URL('../src/pages/HomePage.tsx',import.meta.url),'utf8');
 assert.match(source,/const \[searchParams, setSearchParams\] = useSearchParams\(\)/);
 assert.match(source,/const clearMobileRouteParams = \(\) => \{[\s\S]*?new URLSearchParams\(searchParams\)[\s\S]*?\.delete\("floor"\)[\s\S]*?\.delete\("store"\)[\s\S]*?setSearchParams\(next, \{ replace: true \}\)/);
 assert.match(source,/const handleMobileStoreSelect = \(store: Store\) => \{\s*clearMobileRouteParams\(\)/);
 assert.match(source,/onFloorChange=\{\(floor\) => \{\s*clearMobileRouteParams\(\);\s*handleFloorSelect\(floor\)/);
 assert.match(source,/onStoreClear=\{\(\) => \{\s*clearMobileRouteParams\(\)/);
 assert.match(source,/<FloorSelector[^\n]+onSelect=\{handleFloorSelect\}/);
});
