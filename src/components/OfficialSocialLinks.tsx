import React from 'react';
import { Github, Send, Youtube } from 'lucide-react';
import { OFFICIAL_GITHUB_REPO_URL, OFFICIAL_TELEGRAM_CHANNEL_URL, OFFICIAL_YOUTUBE_CHANNEL_URL } from '../config/legalAndModerationConfig';
import { OFFICIAL_THREADS_PROFILE_URL, OFFICIAL_X_PROFILE_URL } from '../engine/socialGrowthEngine';
import { useI18n } from '../context/I18nContext';
import type { UiTranslationKey } from '../i18n';

const XIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const ThreadsIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M19 12a7 7 0 1 0-3.2 5.9" />
    <path d="M15.5 11.8c0-2.6-1.4-4.1-3.6-4.1-2 0-3.4 1.3-3.4 3.2 0 1.8 1.3 3 3.2 3 1.4 0 2.5-.7 3.1-1.8" />
    <path d="M15.5 10.6c.2 3.1-.4 5-2.1 5.6" />
  </svg>
);


type Placement = 'footer' | 'landing-header' | 'profile-header' | 'legal-support';

const LINKS: readonly {
  id: string;
  href: string;
  labelKey: UiTranslationKey;
  name: string;
  handle?: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'telegram', href: OFFICIAL_TELEGRAM_CHANNEL_URL, labelKey: 'legal.telegramChannel', name: 'Telegram', handle: '@catenglishtv', Icon: Send },
  { id: 'youtube', href: OFFICIAL_YOUTUBE_CHANNEL_URL, labelKey: 'legal.youtubeChannel', name: 'YouTube', handle: '@catenglish_tv', Icon: Youtube },
  { id: 'github', href: OFFICIAL_GITHUB_REPO_URL, labelKey: 'legal.githubRepository', name: 'GitHub', Icon: Github },
  { id: 'x', href: OFFICIAL_X_PROFILE_URL, labelKey: 'footer.social.x', name: 'X', Icon: XIcon },
  { id: 'threads', href: OFFICIAL_THREADS_PROFILE_URL, labelKey: 'footer.social.threads', name: 'Threads', Icon: ThreadsIcon },
];

/** One source of truth for public Catenglish links. No account data or tracking. */
export const OfficialSocialLinks: React.FC<{ placement: Placement }> = ({ placement }) => {
  const { t } = useI18n();
  const compact = placement === 'landing-header' || placement === 'profile-header';
  const footer = placement === 'footer';
  const contacts = placement === 'legal-support';
  const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 rounded-lg';
  const linkClass = compact
    ? 'w-9 h-9 inline-flex shrink-0 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white'
    : footer
      ? 'h-9 px-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white whitespace-nowrap'
      : 'min-h-10 px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-sm font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-2 whitespace-nowrap';

  const testPrefix = contacts ? 'legal-support' : footer ? 'footer-social' : placement + '-social';
  return (
    <nav aria-label={t('legal.officialChannels')} data-testid={placement + '-official-links'} className={`flex flex-wrap items-center ${compact ? 'gap-0.5' : 'gap-2'}`}>
      {LINKS.map(({ id, href, labelKey, name, handle, Icon }) => (
        <a
          key={id}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={testPrefix + '-' + id}
          aria-label={t(labelKey)}
          title={t(labelKey)}
          className={`${linkClass} ${focus} transition-colors`}
        >
          <span aria-hidden="true" className="inline-flex shrink-0">
            <Icon className={compact ? 'w-4 h-4 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
          </span>
          {!compact && <span>{contacts ? (handle ?? name) : name}</span>}
        </a>
      ))}
    </nav>
  );
};
