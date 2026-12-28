# Mobile route priority implementation plan

Goal: keep the whole floor map and selected route visible on small mobile screens; details remain an intentional tap. User approved compact information bar.

Approaches: (1) shorten only existing overlay, which can still overlap on short screens; (2) recommended normal-flow top controls and bottom compact bar with a fitted, non-overlapping map area; preserve desktop and data; (3) hide details entirely, which loses discoverability. Use (2).

Constraints: mobile only (<640px), preserve pin coordinates/route computation, search/categories/floors/list/event navigation, detail page and menus; no production deployment until separately approved. No additional paid dependencies.

- [x] Baseline 24 node tests and Vite build.
- [x] Add SSR tests in tests/mobile-route-priority.test.mjs: selected route visible, details intentionally linked, route instruction not auto-expanded, map and sheet normal flow. Verify fail on base.
- [x] Modify MobileMapExplorer.tsx, with a narrowly scoped HomePage.tsx mobile deep-link clear to prevent stale URL re-selection. Fit map within flex area using CSS container-query units/aspect ratio, preserve pin overlay coordinates; move floor controls above map in a small row to avoid covering route. On selection close search and list, use compact bottom bar with store name, floor, detail link and explicit close, keep list accessible through its button.
- [x] Run all node tests and Vite build; browser checks at 375x667, 390x700, 390x844, 1280 desktop; verify pin, search cross-floor/result selection, detail/page back, route clear, events and PC unchanged. Check diff.
- [x] Prepare local branch commit; stop before merge/deploy.

Verification: base 24 tests; new four tests 2 initial layout red, 1 existing baseline, deep link red then green. Final 28/28 and Vite production build passed. Actual Chromium public-data local preview at 375x667, 390x700, 390x844: 2F route information bar 68px; no map overlap, ratio unchanged. Live 2F route begins 35.5,49.5. Cross-floor search, existing menu, detail return, explicit X, floor selection, new pin, unrelated query retention, event slide/popup, desktop 1280x900 equal map/list heights and route/menu checked. Physical iOS/Android not tested. Existing pin overlap behavior outside scope. No main push or deployment.
## 16:54 user revision: show the full card below the map
The user clarified they want all existing store information to appear automatically under the map, not a compact-only bar. Supersedes the compact bar design above. When selected, release the fixed mobile container height, preserve the map at full available width and native ratio, and let the full store card follow in standard document flow. Scroll for details on short phones; no closing is needed to see the route. Preserve search, list, details, route-clear and mobile-only shared-link handling. Selected store scrolls to top on mobile; desktop remains untouched.

- Updated the two SSR layout/panel tests and observed both fail before implementation; all 28 tests passed after change. Vite build passed.
- Public-data local preview: 390x700 2F selected map 375x308.79 px, card starts at exact map bottom y535.79; card height 242px; overlap 0px; no modal. After 157.67px normal document scroll, both map (y69.33 to378.12) and full card (y378.12 to620.12) visible, route retained. 390x844 same 375px width and full panel available. 375x667 1F 360x332.41px and 3F 360x317.66px, full width, no overlap, route fully present. Search cross-floor result, detail return, explicit close, event dialog, PC1280x900 map/list equal height 673.76px confirmed. Physical devices not tested. Production untouched.