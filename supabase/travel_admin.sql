-- NBN Travel admin: approve halal certificates and Featured requests.
-- One entry point: public.travel_admin(p_path, p_body) returns {"status": int, "body": json}.
-- Only the admin emails below can use it. Safe to run more than once.

create or replace function public.travel_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(lower(auth.jwt()->>'email'), '') = any (array['kaarti@rjd7.com','karthz.restujaya@gmail.com','kaarthigeyen.ramachandren85@gmail.com','kaarthigeyen.ramachandren.85@gmail.com']);
$$;

create or replace function public.travel_admin(p_path text, p_body jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id text; v_kind text; v_days int; n int;
begin
  if auth.uid() is null then return jsonb_build_object('status',401,'body',jsonb_build_object('error','login')); end if;
  if not travel_is_admin() then return jsonb_build_object('status',403,'body',jsonb_build_object('error','not_admin')); end if;
  v_id := p_body->>'id'; v_kind := p_body->>'kind';

  if p_path = 'list' then
    return jsonb_build_object('status',200,'body',jsonb_build_object(
      'place_certs', coalesce((select jsonb_agg(jsonb_build_object('kind','place','id',id,'name',name,'town',town,'by',added_by_name,
          'photo',photo,'cert_photo',cert_photo,'created_at',created_at) order by created_at)
        from travel_places where cert_status = 'pending' and not hidden), '[]'),
      'shop_certs', coalesce((select jsonb_agg(jsonb_build_object('kind','shop','id',id,'name',name,'town',town,'by',owner_email,
          'phone',phone,'photo',photo,'cert_photo',cert_photo,'created_at',created_at) order by created_at)
        from travel_merchants where cert_status = 'pending'), '[]'),
      'featured', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'town',town,'section',case when halal then 'halal' else 'nonhalal' end,
          'by',owner_email,'phone',phone,'line_id',line_id,'created_at',created_at) order by created_at)
        from travel_merchants where featured_status = 'requested'), '[]'),
      'active_featured', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'town',town,'until',featured_until) order by featured_until)
        from travel_merchants where featured_until > now()), '[]')));

  elsif p_path in ('cert/approve','cert/reject') then
    if v_kind = 'place' then
      update travel_places set cert_status = case when p_path = 'cert/approve' then 'approved' else 'rejected' end,
        halal_status = case when p_path = 'cert/approve' then 'certified' else halal_status end
        where id = v_id and cert_status = 'pending';
    elsif v_kind = 'shop' then
      update travel_merchants set cert_status = case when p_path = 'cert/approve' then 'approved' else 'rejected' end
        where id = v_id and cert_status = 'pending';
    else return jsonb_build_object('status',400,'body',jsonb_build_object('error','kind')); end if;
    get diagnostics n = row_count;
    return jsonb_build_object('status', case when n = 1 then 200 else 404 end, 'body', jsonb_build_object('ok', n = 1));

  elsif p_path = 'featured/approve' then
    v_days := least(greatest(coalesce((p_body->>'days')::int, 30), 1), 366);
    update travel_merchants set featured_status = 'active', featured_until = now() + make_interval(days => v_days)
      where id = v_id and featured_status = 'requested';
    get diagnostics n = row_count;
    return jsonb_build_object('status', case when n = 1 then 200 else 404 end, 'body', jsonb_build_object('ok', n = 1));

  elsif p_path = 'featured/reject' then
    update travel_merchants set featured_status = null where id = v_id and featured_status = 'requested';
    get diagnostics n = row_count;
    return jsonb_build_object('status', case when n = 1 then 200 else 404 end, 'body', jsonb_build_object('ok', n = 1));

  elsif p_path = 'featured/stop' then
    update travel_merchants set featured_until = null, featured_status = null where id = v_id;
    get diagnostics n = row_count;
    return jsonb_build_object('status', case when n = 1 then 200 else 404 end, 'body', jsonb_build_object('ok', n = 1));
  end if;
  return jsonb_build_object('status',404,'body',jsonb_build_object('error','path'));
end $$;

revoke all on function public.travel_admin(text, jsonb) from public;
grant execute on function public.travel_admin(text, jsonb) to authenticated;
revoke all on function public.travel_is_admin() from public;
grant execute on function public.travel_is_admin() to authenticated;
