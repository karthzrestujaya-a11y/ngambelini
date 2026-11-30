-- Phone + LINE of approved shops (they agreed to show them when listing), read by the Eat screen.
create or replace function public.travel_shop_contacts(p_town text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'phone',coalesce(phone,''),'line_id',coalesce(line_id,''))), '[]'::jsonb)
  from travel_merchants where status = 'approved' and (p_town is null or lower(town) = lower(p_town));
$$;
grant execute on function public.travel_shop_contacts(text) to anon, authenticated;
