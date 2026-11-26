-- Run ONLY after 0021 has been live for a while and community history looks right. This permanently removes the old copies and frees their space.
-- First, see what you are about to remove and what replaced it:
select (select count(*) from public.ext_price_observations_v1) as old_price_rows, (select count(*) from public.ext_prices) as new_price_rows,
       (select count(*) from public.ext_chart_series_v1) as old_charts, (select count(*) from public.ext_charts) as new_charts;
-- Then run these two lines by themselves:
-- drop table if exists public.ext_price_observations_v1;
-- drop table if exists public.ext_chart_series_v1;
