# BIFC2 event news Implementation Plan

> For agentic workers: native implementation, test-first. Steps use checkbox syntax.

**Goal:** Make upcoming public BIFC2 events discoverable without changing the map.
**Architecture:** A versioned static public JSON feed, validated and classified in the browser by Asia/Seoul time; React home summary and separate events route. Existing scheduled monitoring is the collection and validation workflow.
**Tech Stack:** React, TypeScript, Vite, React Router, GitHub Pages, Node test runner.
**Spec:** docs/superpowers/specs/2026-12-25-bifc2-event-news-design.md

## Global constraints
- Only public, verified, BIFC2-specific events; no unverified sample in production.
- Preserve Supabase tables, auth, store data, map routes, GitHub Pages settings. No new dependency, paid service or credential.
- Explicit start/end dates (KST); include exact hours if known, do not fabricate. Safe HTTPS source links only. Unknown values labelled.
- Existing three floors use existing floor/deep-link route; upper floors no route.
- Feed load/error/empty states must never affect existing map.

## Review focus
- Seoul date boundary at 15:00 UTC; date-only events visible through end day.
- Expired timed event, future multi-day event, verification malformed or cancelled.
- Invalid URL and invalid date/time, duplicate event IDs.
- Upper floor cannot get fake route; unknown store uses floor only.
- No content if feed missing, malformed or empty; map still loads.

### 1. Feed contract and pure rules
- [x] Write Node tests for input validation, date boundary, dedupe, sort, current/future grouping, cancelled/expired filtering and mapped-floor link generation.
- [x] Run tests to confirm missing module failure.
- [x] Implement src/utils/publicEvents.ts and public/events.json (only verified real events, with actual check date); no fake production record.
- [x] Run tests and inspect data.

### 2. UI and routing
- [x] Add component test for rendered current/future event cards, error/empty state, official link, map/outside floor; run red before implementation.
- [x] Add usePublicEvents hook, PublicEventsPanel component and EventsPage; expose route via App, Header, BottomNav and HomePage; respect bilingual labels, existing layout. No new dependencies.
- [ ] Build, run event tests and existing guide-smoke.py dist. Preview desktop/mobile, check source and deep links, map not regressed.

### 3. Release and collection
- [ ] Commit exact changed files to feature branch; review diff, push branch, validate no unwanted file. Merge/deploy only verified intended UI and public feed.
- [ ] Verify actual GitHub Pages deployment and live public Events page; register existing monitoring extension for official sources, source-date/venue/expiry checks, data-only publish after verification, no unverified entries, no-op when unchanged. No external contact/paid services.
