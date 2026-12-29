import { getClientBuildInfo } from '../config/buildInfo.ts';

export type FunnelAnalyticsEventName =
  | 'warmup_started'
  | 'warmup_completed'
  | 'first_lesson_started'
  | 'first_lesson_completed'
  | 'signup_after_success'
  | 'invite_tab_viewed'
  | 'invite_link_copied'
  | 'invite_code_entered'
  | 'cat_card_copied'
  | 'cat_card_downloaded'
  | 'crate_unlock_attempted'
  | 'partner_cta_clicked'
  | 'goal_question_viewed'
  | 'goal_question_answered'
  | 'goal_question_skipped'
  | 'quicksetup_completed'
  | 'quicksetup_skipped'
  | 'boat_voyage_started'
  | 'boat_voyage_completed'
  | 'boat_return_clicked'
  | 'lesson_task_correct'
  | 'spin_earned'
  | 'spin_used'
  | 'line_match'
  | 'nudge_used'
  | 'blast_used'
  | 'absorb_done'
  | 'promotion_chosen'
  | 'boss_result'
  | 'session_length'
  | 'purchase'
  | 'hero_cta_click'
  | 'scroll_to_demo'
  | 'demo_start'
  | 'demo_phrase_completed'
  | 'resident_pass_viewed'
  | 'resident_pass_shared'
  | 'visit_started'
  | 'kids_adventure_started'
  | 'kids_adventure_completed'
  | 'kids_practice_started'
  | 'kids_practice_completed'
  | 'landing_viewed'
  | 'audience_setup_started'
  | 'audience_age_kids'
  | 'audience_age_teens'
  | 'audience_age_adults'
  | 'audience_for_self'
  | 'audience_for_child'
  | 'audience_for_students'
  | 'audience_for_unknown'
  | 'audience_goal_speak'
  | 'audience_goal_school'
  | 'audience_goal_travel'
  | 'audience_goal_work_study'
  | 'audience_goal_unknown'
  | 'audience_level_a1'
  | 'audience_level_a2'
  | 'audience_level_b1plus';

export interface ProductAnalyticsEvent {
  name: FunnelAnalyticsEventName;
  timestampIso: string;
  version: string;
  commit: string;
  utmSource: string | null;
  meta?: Record<string, string | number | boolean>;
}

const UTM_SESSION_KEY = 'catenglish_utm_source_v1';
// Existing in-memory analytics can distinguish known acquisition channels;
// never persist arbitrary URL text, email, referral code or user identifier.
const SAFE_UTM_SOURCES = new Set(['youtube','youtube_shorts','telegram','telegram_launch','instagram','threads','pinterest','github','direct','other']);
export function sanitizeUtmSource(value: unknown): string | null {
  if(typeof value!=='string'||!value.trim())return null;
  const normalized=value.trim().toLowerCase();
  return SAFE_UTM_SOURCES.has(normalized)?normalized:'other';
}
const MAX_ANALYTICS_EVENTS = 50;
const recordedAnalyticsEvents: ProductAnalyticsEvent[] = [];

export function resolveUtmSource(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('utm_source')?.trim();
    if (fromUrl) {
      const clean = sanitizeUtmSource(fromUrl)!;
      try {
        window.sessionStorage?.setItem(UTM_SESSION_KEY, clean);
      } catch {
        // ignore storage failures
      }
      return clean;
    }
    const stored = window.sessionStorage?.getItem(UTM_SESSION_KEY)?.trim();
    const safe = sanitizeUtmSource(stored);
    if(safe&&safe!==stored) {
      try{window.sessionStorage?.setItem(UTM_SESSION_KEY,safe);}catch{/* storage unavailable */}
    }
    return safe;
  } catch {
    return null;
  }
}

export function trackProductEvent(
  name: FunnelAnalyticsEventName,
  meta?: Record<string, string | number | boolean>
): ProductAnalyticsEvent {
  const build = getClientBuildInfo();
  const event: ProductAnalyticsEvent = {
    name,
    timestampIso: new Date().toISOString(),
    version: build.version,
    commit: build.commit,
    utmSource: resolveUtmSource(),
    ...(meta && Object.keys(meta).length > 0 ? { meta } : {}),
  };

  recordedAnalyticsEvents.push(event);
  if (recordedAnalyticsEvents.length > MAX_ANALYTICS_EVENTS) {
    recordedAnalyticsEvents.splice(0, recordedAnalyticsEvents.length - MAX_ANALYTICS_EVENTS);
  }

  if (typeof window !== 'undefined') {
    try {
      const target = window as unknown as {
        __CATENGLISH_ANALYTICS__?: ProductAnalyticsEvent[];
      };
      if (!Array.isArray(target.__CATENGLISH_ANALYTICS__)) {
        target.__CATENGLISH_ANALYTICS__ = [];
      }
      target.__CATENGLISH_ANALYTICS__.push(event);
      if (target.__CATENGLISH_ANALYTICS__.length > MAX_ANALYTICS_EVENTS) {
        target.__CATENGLISH_ANALYTICS__.splice(
          0,
          target.__CATENGLISH_ANALYTICS__.length - MAX_ANALYTICS_EVENTS
        );
      }
      window.dispatchEvent(
        new CustomEvent('catenglish:analytics', {
          detail: event,
        })
      );
      if (typeof fetch === 'function') {
        void fetch('/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: event.name }),
          keepalive: true,
        }).catch(() => {
          // Non-blocking best-effort analytics sink
        });
      }
    } catch {
      // Non-blocking first-party event dispatch
    }
  }

  return event;
}

export function getRecordedProductEvents(): ProductAnalyticsEvent[] {
  return [...recordedAnalyticsEvents];
}

export function clearRecordedProductEvents(): void {
  recordedAnalyticsEvents.length = 0;
}

const VISIT_SESSION_KEY='catenglish_visit_reported_v1';
let visitReportedInMemory=false;
/** Per-tab browser session reporting; no ID or fingerprint is transmitted. Not unique people. */
export function reportVisitOnce():void {
  if(typeof window==='undefined'||visitReportedInMemory)return;
  try {
    if(window.sessionStorage?.getItem(VISIT_SESSION_KEY)==='1'){visitReportedInMemory=true;return;}
    window.sessionStorage?.setItem(VISIT_SESSION_KEY,'1');
  }catch{/* storage-blocked browsing reports once per loaded document */}
  visitReportedInMemory=true;
  trackProductEvent('visit_started');
}
