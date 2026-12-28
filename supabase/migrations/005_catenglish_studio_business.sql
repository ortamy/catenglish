-- Owner dashboard only: aggregate anonymous visits and provider-verified transactions.
begin;
create or replace function public.catenglish_studio_business_read(p_token_hash text,p_days integer default 30)
returns jsonb language plpgsql stable security definer set search_path=pg_catalog as $$
declare
  current_day date := (now() at time zone 'UTC')::date;
  period_days integer := least(90,greatest(1,coalesce(p_days,30)));
  start_at timestamptz := ((current_day-period_days+1)::timestamp at time zone 'UTC');
  end_at timestamptz := ((current_day+1)::timestamp at time zone 'UTC');
  result jsonb;
begin
  -- Reuse the canonical session + admin authorization; never trust user identity from the browser.
  if coalesce((public.catenglish_studio_read(p_token_hash,1,1,0)->>'authorized')::boolean,false) is not true then
    return jsonb_build_object('authorized',false);
  end if;
  with confirmations as materialized (
    select order_id,min(received_at) as recorded_at
    from catenglish_private.platega_events where status='CONFIRMED' group by order_id
  ), orders as materialized (
    select o.*,c.recorded_at as confirmed_at from catenglish_private.platega_orders o
    left join confirmations c on c.order_id=o.id
  ), daily_payments as (
    select (confirmed_at at time zone 'UTC')::date as day,count(*) confirmations,sum(amount_rub) gross
    from orders where confirmed_at>=start_at and confirmed_at<end_at group by 1
  ), daily_grants as (
    select (granted_at at time zone 'UTC')::date as day,count(*) grants
    from orders where granted_at>=start_at and granted_at<end_at group by 1
  ), recent as (
    select id,tariff_id,amount_rub,coins,state,created_at,updated_at,confirmed_at,granted_at
    from orders where created_at>=start_at or updated_at>=start_at or confirmed_at>=start_at
    order by updated_at desc,id limit 50
  )
  select jsonb_build_object(
    'authorized',true,'currency','RUB','days',period_days,
    'confirmedGrossRub',coalesce((select sum(amount_rub) from orders where confirmed_at>=start_at and confirmed_at<end_at),0),
    'confirmedPayments',(select count(*) from orders where confirmed_at>=start_at and confirmed_at<end_at),
    'checkoutsStarted',(select count(*) from orders where created_at>=start_at and created_at<end_at),
    'checkoutsConfirmed',(select count(*) from orders where created_at>=start_at and created_at<end_at and confirmed_at is not null),
    'coinsGrantedOrders',(select count(*) from orders where granted_at>=start_at and granted_at<end_at),
    'unresolvedOrders',(select count(*) from orders where state in ('creating','pending','review_required','disputed')),
    'paymentIssues',(select count(*) from orders where state in ('review_required','disputed','partially_refunded','chargebacked')),
    'paymentCoverageSince',(select min(created_at) from orders),
    'visitCoverageSince',(select min(day) from catenglish_private.product_events_daily where event_name='visit_started'),
    'landingCoverageSince',(select min(day) from catenglish_private.product_events_daily where event_name='landing_viewed'),
    'daily',coalesce((select jsonb_agg(jsonb_build_object('day',current_day-period_days+1+days.i,
      'confirmedPayments',coalesce(p.confirmations,0),'confirmedGrossRub',coalesce(p.gross,0),'coinsGrantedOrders',coalesce(g.grants,0)) order by days.i)
      from generate_series(0,period_days-1) days(i)
      left join daily_payments p on p.day=current_day-period_days+1+days.i
      left join daily_grants g on g.day=current_day-period_days+1+days.i),'[]'::jsonb),
    'recentOrders',coalesce((select jsonb_agg(jsonb_build_object('orderId',id,'tariffId',tariff_id,
      'amountRub',amount_rub,'coins',coins,'state',state,'createdAt',created_at,'updatedAt',updated_at,
      'confirmedAt',confirmed_at,'grantedAt',granted_at) order by updated_at desc,id) from recent),'[]'::jsonb)
  ) into result;
  return result;
end
$$;
revoke all on function public.catenglish_studio_business_read(text,integer) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_studio_business_read(text,integer) to service_role;
commit;
