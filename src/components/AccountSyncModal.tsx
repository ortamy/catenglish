import { redactCloudProgress } from '../engine/cloudProgressPrivacy';
import React, { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Gift,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  User,
  X,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { sanitizeNickname } from '../engine/multiplayerEngine';
import { QUIET_BACKDROP_PRESET, QUIET_DIALOG_PRESET } from '../engine/quietMotion';
import { REFERRAL_NEWCOMER_COINS, normalizeReferralCode } from '../engine/socialGrowthEngine';
import { UserProgress } from '../types/learning';
import { LinkedAccountSummary } from '../types/multiplayer';

interface AccountSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  playerId: string;
  nickname: string;
  progress: UserProgress;
  linkedAccount: LinkedAccountSummary | null;
  authToken: string | null;
  initialReferralCode?: string | null;
  initialMode?: 'link' | 'login';
  accountSyncBusy?: boolean;
  onNicknameChange?: (nextNickname: string) => void;
  onAccountLinked: (
    account: LinkedAccountSummary,
    token: string,
    updatedProgress?: UserProgress,
    referralApplied?: boolean,
    referralCoinsAwarded?: number
  ) => void;
  onAccountLoaded: (
    account: LinkedAccountSummary,
    token: string,
    loadedProgress: UserProgress,
    mergedGuestProgress?: boolean
  ) => void;
  onSyncNow: () => Promise<boolean>;
  onSignOut: () => void;
}

const EMAIL_VALIDATION_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const AccountSyncModal: React.FC<AccountSyncModalProps> = ({
  isOpen,
  onClose,
  playerId,
  nickname,
  progress,
  linkedAccount,
  initialReferralCode,
  initialMode = 'link',
  accountSyncBusy = false,
  onNicknameChange,
  onAccountLinked,
  onAccountLoaded,
  onSyncNow,
  onSignOut,
}) => {
  const { t, locale } = useI18n();
  const [mode, setMode] = useState<'link' | 'login'>(initialMode);
  const [importGuest, setImportGuest] = useState(false);
  const [nicknameInput, setNicknameInput] = useState(nickname);
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [referralCodeInput, setReferralCodeInput] = useState(
    initialReferralCode ?? progress.socialGrowth?.incomingRefCode ?? ''
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setImportGuest(false);
    setNicknameInput(nickname);
    setError(null);
    setStatusMsg(null);
  }, [isOpen, initialMode, nickname]);

  useEffect(() => {
    const incoming = initialReferralCode ?? progress.socialGrowth?.incomingRefCode;
    if (incoming && !referralCodeInput) {
      setReferralCodeInput(incoming);
    }
  }, [initialReferralCode, progress.socialGrowth?.incomingRefCode, referralCodeInput]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy && !accountSyncBusy) {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, busy, accountSyncBusy, onClose]);

  const guestLessonsCount = Object.keys(progress.lessonRecords ?? {}).length;
  const guestOutfitsCount = (progress.ownedOutfitIds ?? []).length;
  const guestCoinsCount = progress.coins ?? 60;
  const isActionBusy = busy || accountSyncBusy;

  const validateCredentials = (): string | null => {
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_VALIDATION_REGEX.test(cleanEmail)) {
      return t('auth.errInvalidEmail');
    }
    if (passcode.trim().length < 6) {
      return t('auth.errShortPassword');
    }
    if (passcode.length > 128) {
      return t('auth.errLongPassword');
    }
    if (mode === 'link' && nicknameInput.trim().length > 0 && nicknameInput.trim().length < 2) {
      return t('auth.errShortNickname');
    }
    return null;
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    const validationError = validateCredentials();
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);
    try {
      const normalizedRef = normalizeReferralCode(referralCodeInput);
      const chosenNickname = sanitizeNickname(nicknameInput || nickname);
      const cleanEmail = email.trim();
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'CatenglishApp',
        },
        body: JSON.stringify({
          email: cleanEmail,
          password: passcode,
          passcode,
          playerId,
          nickname: chosenNickname,
          progress: redactCloudProgress(progress),
          referralCode: normalizedRef ?? undefined,
        }),
      });
      const data = (await res.json()) as {
        account?: LinkedAccountSummary;
        token?: string;
        progress?: UserProgress;
        referralApplied?: boolean;
        referralCoinsAwarded?: number;
        error?: string;
      };
      if (!res.ok || !data.account || !data.token || !data.progress) {
        setError(data.error ?? t('auth.errCreateFailed'));
      } else {
        onNicknameChange?.(data.account.nickname);
        onAccountLinked(
          data.account,
          data.token,
          data.progress,
          data.referralApplied,
          data.referralCoinsAwarded
        );
        setStatusMsg(
          data.referralApplied
            ? `Account created and referral activated (+${data.referralCoinsAwarded ?? REFERRAL_NEWCOMER_COINS} Coins)! Your friend was credited too.`
            : 'Account created! Your XP, coins, lessons, and outfits are now synced.'
        );
        setPasscode('');
        setShowPassword(false);
      }
    } catch {
      setError(t('auth.errCreateNetwork'));
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);

    const validationError = validateCredentials();
    if (validationError) {
      setError(validationError);
      return;
    }

    setBusy(true);
    try {
      const cleanEmail = email.trim();
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'CatenglishApp',
        },
        body: JSON.stringify({
          email: cleanEmail,
          password: passcode,
          passcode,
          ...(importGuest ? { guestProgress: redactCloudProgress(progress) } : {}),
        }),
      });
      const data = (await res.json()) as {
        account?: LinkedAccountSummary;
        token?: string;
        progress?: UserProgress;
        mergedGuestProgress?: boolean;
        error?: string;
      };
      if (!res.ok || !data.account || !data.token || !data.progress) {
        setError(data.error ?? t('auth.errLoginFailed'));
      } else {
        onAccountLoaded(data.account, data.token, data.progress, data.mergedGuestProgress);
        setStatusMsg(
          data.mergedGuestProgress
            ? 'Signed in! Your guest progress and cloud save were merged safely.'
            : 'Signed in! Cloud progress and outfits loaded onto this device.'
        );
        setPasscode('');
        setShowPassword(false);
      }
    } catch {
      setError(t('auth.errLoginNetwork'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          key="account-sync-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t('auth.modalTitle')}
          data-testid="account-sync-modal"
          {...QUIET_BACKDROP_PRESET}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/45"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <m.div
            key="account-sync-modal-panel"
            {...QUIET_DIALOG_PRESET}
            className="w-full max-w-md max-h-full overflow-y-auto overflow-x-hidden rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] shadow-2xl p-4 sm:p-5 space-y-4"
          >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-2">
              <Cloud className="w-5 h-5 text-emerald-600 shrink-0" />
              {t('auth.modalTitle')}
            </h2>
            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5 leading-relaxed">
              {t('auth.modalDesc')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-800 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {linkedAccount ? (
          <div className="space-y-3 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 p-4">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">{t('auth.signedInAs', { email: linkedAccount.email })}</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] tabular-nums">
              Cat Name: <strong>{linkedAccount.nickname}</strong> · Last synced:{' '}
              {new Date(linkedAccount.lastSyncedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-emerald-200/80 dark:border-emerald-800/70 bg-white dark:bg-[var(--surface-card)] px-3 py-2 text-center tabular-nums">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)]">
                  XP
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{progress.xp}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)]">
                  Coins
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{guestCoinsCount}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[var(--text-muted)]">
                  Lessons
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{guestLessonsCount}</p>
              </div>
            </div>
            {(linkedAccount.referralCode || progress.socialGrowth?.myReferralCode) && (
              <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] tabular-nums">
                Invite Code:{' '}
                <strong className="font-mono">
                  {linkedAccount.referralCode ?? progress.socialGrowth?.myReferralCode}
                </strong>{' '}
                · Friends invited:{' '}
                <strong>{progress.socialGrowth?.referralCount ?? 0}</strong>
              </p>
            )}
            {statusMsg && (
              <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">{statusMsg}</p>
            )}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <button
                type="button"
                data-testid="account-sync-now-btn"
                disabled={isActionBusy}
                onClick={async () => {
                  setBusy(true);
                  const ok = await onSyncNow();
                  setBusy(false);
                  setStatusMsg(ok ? 'Synced latest progress & outfits!' : 'Could not sync right now.');
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isActionBusy ? 'animate-spin' : ''}`} />
                {isActionBusy ? t('common.syncing') : t('auth.syncNowBtn')}
              </button>
              <button
                type="button"
                data-testid="account-logout-btn"
                onClick={() => {
                  onSignOut();
                  setStatusMsg(null);
                  setError(null);
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                {t('common.logOut')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)]">
              <button
                type="button"
                data-testid="account-tab-link"
                onClick={() => {
                  setMode('link');
                  setError(null);
                  setStatusMsg(null);
                }}
                className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
                  mode === 'link'
                    ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                    : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                {t('auth.tabCreate')}
              </button>
              <button
                type="button"
                data-testid="account-tab-login"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setStatusMsg(null);
                }}
                className={`min-h-[42px] rounded-lg text-xs font-bold transition-colors ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                    : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                {t('auth.tabLogin')}
              </button>
            </div>

            {/* Guest Progress Migration / Smart Merge Preview */}
            <div
              data-testid="guest-migration-preview"
              className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/80 dark:bg-[var(--surface-subtle)] p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-800 dark:text-[var(--text-primary)]">
                  {mode === 'link'
                    ? t('auth.guestPreviewLink')
                    : t('auth.guestPreviewLogin')}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {t('auth.zeroDataLoss')}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
                <div className="rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200/80 dark:border-[var(--border-hairline)] py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] font-medium">XP</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{progress.xp}</p>
                </div>
                <div className="rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200/80 dark:border-[var(--border-hairline)] py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] font-medium">{t('profile.coins')}</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{guestCoinsCount}</p>
                </div>
                <div className="rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200/80 dark:border-[var(--border-hairline)] py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] font-medium">{t('nav.lessons')}</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{guestLessonsCount}</p>
                </div>
                <div className="rounded-lg bg-white dark:bg-[var(--surface-card)] border border-slate-200/80 dark:border-[var(--border-hairline)] py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 dark:text-[var(--text-muted)] font-medium">{t('nav.outfitShop')}</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{guestOutfitsCount}</p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] leading-snug">
                {mode === 'link'
                  ? t('auth.guestLinkDesc')
                  : (locale === 'ru' ? 'При входе загрузится облачный профиль.' : locale === 'es' ? 'Al iniciar sesión se cargará tu perfil.' : 'Signing in loads your cloud profile.')}
              </p>
              {mode === 'login' && (
                <label className="flex items-start gap-2 text-xs font-medium text-slate-700 dark:text-[var(--text-secondary)]">
                  <input type="checkbox" checked={importGuest} onChange={(e) => setImportGuest(e.target.checked)} />
                  {locale === 'ru' ? 'Перенести гостевой прогресс в этот аккаунт' : locale === 'es' ? 'Importar el progreso de invitado a esta cuenta' : 'Import this guest progress into my account'}
                </label>
              )}
            </div>

            <form
              noValidate
              onSubmit={mode === 'link' ? handleLinkSubmit : handleLoginSubmit}
              className="space-y-3"
            >
              {mode === 'link' && (
                <div>
                  <label
                    htmlFor="account-nickname-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] mb-1"
                  >
                    {t('auth.catNicknameLabel')}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="account-nickname-input"
                      data-testid="account-nickname-input"
                      type="text"
                      maxLength={20}
                      value={nicknameInput}
                      onChange={(e) => setNicknameInput(e.target.value)}
                      placeholder={t('auth.catNicknameLabel')}
                      autoComplete="nickname"
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="account-email-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] mb-1"
                >
                  {t('auth.emailLabel')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="account-email-input"
                    data-testid="account-email-input"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="account-passcode-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] mb-1"
                >
                  {t('auth.passwordLabel')}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 dark:text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="account-passcode-input"
                    data-testid="account-passcode-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={mode === 'link' ? 'Create a password' : 'Enter your password'}
                    autoComplete={mode === 'link' ? 'new-password' : 'current-password'}
                    className="w-full min-h-[44px] pl-9 pr-11 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    data-testid="account-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-700 dark:hover:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] flex items-center justify-center"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {mode === 'link' && (
                <div>
                  <label
                    htmlFor="account-referral-input"
                    className="block text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] mb-1"
                  >
                    {t('auth.referralLabel', { coins: REFERRAL_NEWCOMER_COINS })}
                  </label>
                  <div className="relative">
                    <Gift className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="account-referral-input"
                      data-testid="account-referral-input"
                      type="text"
                      value={referralCodeInput}
                      onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                      placeholder="CAT-XXXXXX"
                      maxLength={24}
                      className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] font-mono text-xs uppercase text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  data-testid="account-error-msg"
                  className="text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/70 rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}
              {statusMsg && (
                <p
                  role="status"
                  data-testid="account-status-msg"
                  className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3 py-2"
                >
                  {statusMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                data-testid="account-submit-btn"
                className="w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {mode === 'link' ? (
                  <>
                    <Cloud className="w-4 h-4 text-emerald-400" />
                    {busy ? t('auth.creatingSubmit') : t('auth.createSubmit')}
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 text-emerald-400" />
                    {busy ? t('auth.loggingInSubmit') : t('auth.loginSubmit')}
                  </>
                )}
              </button>
            </form>
          </>
        )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};
