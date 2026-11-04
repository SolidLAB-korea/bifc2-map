-- Run this in the Supabase SQL Editor after changing the administrator account.
-- It grants write access to the administrator UUID configured in src/utils/adminAuth.ts.

drop policy if exists "Stores are writable by designated administrator" on public.stores;
create policy "Stores are writable by designated administrator"
on public.stores
for all
to authenticated
using ((select auth.uid()) = '0153f00c-4694-4be5-8567-5174768b5f95'::uuid)
with check ((select auth.uid()) = '0153f00c-4694-4be5-8567-5174768b5f95'::uuid);

drop policy if exists "Route settings are writable by designated administrator" on public.route_settings;
create policy "Route settings are writable by designated administrator"
on public.route_settings
for all
to authenticated
using ((select auth.uid()) = '0153f00c-4694-4be5-8567-5174768b5f95'::uuid)
with check ((select auth.uid()) = '0153f00c-4694-4be5-8567-5174768b5f95'::uuid);
