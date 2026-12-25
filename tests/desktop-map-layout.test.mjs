import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const page=readFileSync(new URL('../src/pages/HomePage.tsx',import.meta.url),'utf8');
test('desktop search list is sized by the map row, not its own content',()=>{
 assert.match(page,/className=\{`.*lg:col-start-1.*\$\{mapRow\}/);
 assert.match(page,/lg:col-start-2.*\$\{mapRow\}/);
 assert.match(page,/lg:absolute lg:inset-0 lg:flex lg:flex-col/);
 assert.match(page,/lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain/);
 assert.doesNotMatch(page,/lg:sticky lg:top-24/);
});
