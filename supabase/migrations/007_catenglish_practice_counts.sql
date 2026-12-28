-- Count anonymous adaptive practice starts and completions; no learner or word identifiers.
create or replace function public.catenglish_record_product_event(p_name text)
returns boolean language plpgsql volatile security definer set search_path=pg_catalog as $$
begin
  if p_name is null or not (p_name = any(array[
    'warmup_started','warmup_completed','first_lesson_started','first_lesson_completed',
    'signup_after_success','invite_tab_viewed','invite_link_copied','invite_code_entered',
    'cat_card_copied','cat_card_downloaded','crate_unlock_attempted','partner_cta_clicked',
    'goal_question_viewed','goal_question_answered','goal_question_skipped',
    'quicksetup_completed','quicksetup_skipped','boat_voyage_started','boat_voyage_completed',
    'boat_return_clicked','lesson_task_correct','spin_earned','spin_used','line_match',
    'nudge_used','blast_used','absorb_done','promotion_chosen','boss_result','session_length',
    'purchase','hero_cta_click','scroll_to_demo','demo_start','demo_phrase_completed',
    'resident_pass_viewed','resident_pass_shared',
    'visit_started', 'kids_adventure_started', 'kids_adventure_completed', 'kids_practice_started', 'kids_practice_completed', 'landing_viewed', 'audience_setup_started', 'audience_age_kids',
    'audience_age_teens',
    'audience_age_adults',
    'audience_for_self',
    'audience_for_child',
    'audience_for_students',
    'audience_for_unknown',
    'audience_goal_speak',
    'audience_goal_school',
    'audience_goal_travel',
    'audience_goal_work_study',
    'audience_goal_unknown',
    'audience_level_a1',
    'audience_level_a2',
    'audience_level_b1plus'
  ])) then return false; end if;
  insert into catenglish_private.product_events_daily(day,event_name,event_count)
  values((now() at time zone 'UTC')::date,p_name,1)
  on conflict(day,event_name) do update set event_count=product_events_daily.event_count+1;
  return true;
end
$$;
revoke all on function public.catenglish_record_product_event(text) from public,anon,authenticated,service_role;
grant execute on function public.catenglish_record_product_event(text) to service_role;
