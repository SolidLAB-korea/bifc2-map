import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';
const source = await readFile(new URL('../src/utils/storeJourney.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } });
const { buildStoreJourney } = await import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
const p=(x,y)=>({x,y});
const desk={name:'안내데스크',floor:'1F',...p(20,82)};
const escalator={name:'에스컬레이터',category:'에스컬레이터',floor:'1F',...p(45,50)};
const upstairsEsc={...escalator,floor:'3F',...p(40,52)};
const fixtures=[desk,escalator,upstairsEsc];
const walk=(floor,start,end)=>{assert.equal(floor,'1F');assert.deepEqual(start,p(20,82));assert.deepEqual(end,p(45,50));return [start,p(26,76),end]};
for(const floor of ['1F','2F','3F']){
 test(floor+' selection reuses destination route and no cross-floor line',()=>{
   const store={name:'매장 '+floor,floor,...p(51,63)};
   const points=[floor==='1F'?desk:p(42,51),p(50,62)].map(({x,y})=>({x,y}));
   const steps=buildStoreJourney(store,fixtures,points,walk);
   assert.deepEqual(steps.map(s=>s.floor),floor==='1F'?['1F']:['1F',floor]);
   assert.deepEqual(steps.at(-1).points,points);
   assert.notDeepEqual(steps.at(-1).points.at(-1),steps.at(-1).destination,'do not invent a final segment to the pin');
   assert.deepEqual(steps.at(-1).destination,p(51,63));
   if(floor!=='1F'){assert.equal(steps[0].kind,'transfer');assert.deepEqual(steps[0].points,[p(20,82),p(26,76),p(45,50)]);}
 });
}
test('missing, ambiguous or invalid facilities never draw invented lines',()=>{
 for(const list of [[desk,upstairsEsc],[desk,escalator,{...escalator,name:'동측 에스컬레이터',x:55}],[desk,{...escalator,y:105}]]){
   const steps=buildStoreJourney({floor:'2F',...p(51,63)},list,[p(40,51),p(50,60)],()=>assert.fail('unsafe walk'));
   assert.deepEqual(steps[0].points,[]);assert.equal(steps[0].destination,null);
 }
});
test('disconnected masks, repeated points and bad inputs remain point-only',()=>{
 const d={floor:'3F',...p(51,63)};
 const steps=buildStoreJourney(d,fixtures,[p(40,51),p(40,51)],()=>null);
 assert.equal(steps[0].points.length,0);assert.equal(steps[1].points.length,0);
 assert.deepEqual(steps[1].destination,p(51,63));
 assert.equal(buildStoreJourney({floor:'3F',x:NaN,y:11},fixtures,[],walk).length,0);
 assert.equal(buildStoreJourney({floor:'P1',...p(20,20)},fixtures,[],walk).length,0);
 assert.equal(buildStoreJourney(d,fixtures,[p(2,2),p(101,42)],()=>[])[1].points.length,0);
});
test('changed destination updates route and pin without pinning an old selection',()=>{
 const a=buildStoreJourney({floor:'3F',...p(41,75)},fixtures,[p(40,52),p(41.5,75.5)],()=>null);
 const b=buildStoreJourney({floor:'3F',...p(60,48)},fixtures,[p(40,52),p(60,48)],()=>null);
 assert.notDeepEqual(a[1].points,b[1].points);
 assert.deepEqual(b[1].destination,p(60,48));
});
test('a mask that snaps far from the mapped transfer does not draw a walking path',()=>{
 const route=buildStoreJourney({floor:'2F',...p(51,63)},fixtures,[p(42,51),p(50,60)],()=>[p(20,82),p(10,20)]);
 assert.deepEqual(route[0].points,[]);
 assert.deepEqual(route[0].destination,p(45,50));
});
