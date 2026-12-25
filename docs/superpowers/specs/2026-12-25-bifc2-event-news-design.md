# BIFC2 public event news design (2026-12-25)

Approved by SolidLAB: building-wide public visitor events (including 22F if publicly accessible), automatic collection and publication of officially verified events; uncertain or tenant-only events stay off public view. Preserve 1–3F existing map, search, store data, DB permissions and navigation. Add a compact one-line home summary (counts only) and independent Events page/tab with dynamic floor filtering, per user approval at 21:29 KST. Include event name, dates, local time if known, floor, venue, fee/reservation when known, brief factual description and official source link, verification date. Seoul time; automatically hide events after end/date, cancelled records and incomplete/unverified records. Map links only on mapped 1F/2F/3F: verified store ID when available, otherwise floor view; no invented upper-floor path. For 22F and others show floor/venue and official source. Event searches: official venue/organizer, facility, Busan City, f22 public announcements; no private events, guesses, scraping bypass or copied promotional images. Check source authenticity and dates, dedupe, correct cancellations. No cost, third-party contact, new connection or credential expansion.

## Approaches
- Manually maintain notices in UI: easy but does not solve discovery.
- New Supabase admin table: dynamic edits, but requires live schema/permission migration and ongoing management.
- Chosen implementation: existing GitHub Pages app with an isolated versioned public event feed JSON, read-only client and existing Dot monitoring. Data-only updates can be independently verified, and store DB/route schema need not change. Public feed contains only verified public records; no unapproved drafts. This is a no-cost first release, with a later dashboard/DB only if needed. Use source URL, verification date, expiry and explicit state; only verified public records pass client validation. If feed is unavailable or no verified future events, display honest empty/error state, never break map.

## Release
Build on current production main in separate checkout; original dirty local checkout untouched. Validate tests, responsive UI, existing route/search and build before production deployment. Do not publish fabricated samples; fixtures are test-only. Record exact commit, build and actual deployed route if published. Initial feed includes the official f22 December Refresh Room one-hour free trial, with access and availability conditions to be checked with the venue. Expired notices remain unpublished. Operational monitoring will publish dated official event facts only after feed feature is deployed and verified, and log no-change results quietly.

## Collection sources
- https://f22.co.kr/notice (official notices, including poster-only announcements)
- https://f22.co.kr/dedicated_space_for_tenants (venue and access conditions)
- https://bifc2-f22.jbooking.kr/ (reservation and availability information)
- https://www.instagram.com/bifc2_f22/ and https://blog.naver.com/bifc2_f22 (public official posts only)
- Busan City and BIFC2 organizer/store sites for verified events.
