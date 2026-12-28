# BIFC2 Store Menu Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development to implement the tasks. Steps use checkbox syntax.

**Goal:** Add sourced menu summaries and verified menu links to existing store detail views.
**Architecture:** Curated src/data/storeMenus.json, validation and exact store identity matching, reusable StoreMenu component.
**Tech Stack:** React, TypeScript, existing Vite/Tailwind build.
**Spec:** docs/superpowers/specs/2026-12-28-bifc2-store-menus-design.md

## Constraints
- Only public verified official branch/brand names; at most five, no brand-only prices.
- Menu URLs HTTPS, no credentials; exact public branch or official menu.
- No DB/schema/map/event/route changes.
- No copied Naver menu data or images, no external service costs.
- Existing 32 map entries and five events remain intact.

## Tasks
- [ ] Write failing tests for parsing, duplicate/unsafe records, exact identity, unsupported prices, link-only presentation and view integration.
- [ ] Implement src/utils/storeMenus.ts parseStoreMenus and findStoreMenu; populate src/data/storeMenus.json curated data.
- [ ] Implement StoreMenu reusable card (KO/EN UI, source/date, branch price basis, safe links); integrate HomePage selected desktop detail and StoreDetailPage; avoid duplicate old menu action where verified data exists.
- [ ] Run full node test suite, TypeScript/Vite build, guide smoke. Verify data/event diff and store identity, then publish through existing GitHub Pages on user-approved main. Verify deployed desktop/mobile view, links, and no regressions.

## Review focus
- Missing/unverified entries render no card; link-only cards never fabricate menu names or prices.
- Brand scope suppresses price; invalid/duplicate/unsafe entries cannot render.
- ID reused under another name/floor fails closed.
- Dates, source and language labels visible on full detail; links open in new tab with safe rel.
- Existing desktop list sizing, event list and mobile map detail navigation preserved.