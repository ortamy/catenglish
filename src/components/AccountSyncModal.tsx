import React, { useEffect, useState } from 'react';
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
import { sanitizeNickname } from '../engine/multiplayerEngine';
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
    loadedProgress: UserProgress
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
  const [mode, setMode] = useState<'link' | 'login'>(initialMode);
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

  if (!isOpen) return null;

  const guestLessonsCount = Object.keys(progress.lessonRecords ?? {}).length;
  const guestOutfitsCount = (progress.ownedOutfitIds ?? []).length;
  const guestCoinsCount = progress.coins ?? 60;
  const isActionBusy = busy || accountSyncBusy;

  const validateCredentials = (): string | null => {
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_VALIDATION_REGEX.test(cleanEmail)) {
      return 'Please enter a valid email address (for example, cat@example.com).';
    }
    if (passcode.trim().length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    if (passcode.length > 128) {
      return 'Password must be 128 characters or fewer.';
    }
    if (mode === 'link' && nicknameInput.trim().length > 0 && nicknameInput.trim().length < 2) {
      return 'Cat nickname must be at least 2 characters.';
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
          progress,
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
      if (!res.ok || !data.account || !data.token) {
        setError(data.error ?? 'Could not create your account right now.');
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
      setError('Network error while creating your account.');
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
          guestProgress: progress,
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
        setError(data.error ?? 'Email or password did not match.');
      } else {
        onAccountLoaded(data.account, data.token, data.progress);
        setStatusMsg(
          data.mergedGuestProgress
            ? 'Signed in! Your guest progress and cloud save were merged safely.'
            : 'Signed in! Cloud progress and outfits loaded onto this device.'
        );
        setPasscode('');
        setShowPassword(false);
      }
    } catch {
      setError('Network error while signing in.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account & Cloud Sync"
      data-testid="account-sync-modal"
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/45 p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-emerald-600 shrink-0" />
              Save &amp; Sync Account
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              Play as a guest anytime — or sign in so XP, lessons, coins, and cat outfits sync across reloads and devices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account sync modal"
            className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {linkedAccount ? (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">Signed in as {linkedAccount.email}</span>
            </div>
            <p className="text-xs text-slate-700 tabular-nums">
              Cat Name: <strong>{linkedAccount.nickname}</strong> · Last synced:{' '}
              {new Date(linkedAccount.lastSyncedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-emerald-200/80 bg-white px-3 py-2 text-center tabular-nums">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  XP
                </p>
                <p className="text-sm font-bold text-slate-900">{progress.xp}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Coins
                </p>
                <p className="text-sm font-bold text-slate-900">{guestCoinsCount}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Lessons
                </p>
                <p className="text-sm font-bold text-slate-900">{guestLessonsCount}</p>
              </div>
            </div>
            {(linkedAccount.referralCode || progress.socialGrowth?.myReferralCode) && (
              <p className="text-xs text-slate-700 tabular-nums">
                Invite Code:{' '}
                <strong className="font-mono">
                  {linkedAccount.referralCode ?? progress.socialGrowth?.myReferralCode}
                </strong>{' '}
                · Friends invited:{' '}
                <strong>{progress.socialGrowth?.referralCount ?? 0}</strong>
              </p>
            )}
            {statusMsg && (
              <p className="text-xs font-medium text-emerald-800">{statusMsg}</p>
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
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isActionBusy ? 'animate-spin' : ''}`} />
                {isActionBusy ? 'Syncing...' : 'Sync Progress Now'}
              </button>
              <button
                type="button"
                data-testid="account-logout-btn"
                onClick={() => {
                  onSignOut();
                  setStatusMsg(null);
                  setError(null);
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Log Out
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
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
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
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
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Log In
              </button>
            </div>

            {/* Guest Progress Migration / Smart Merge Preview */}
            <div
              data-testid="guest-migration-preview"
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-800">
                  {mode === 'link'
                    ? 'Guest Progress Ready to Migrate'
                    : 'Current Device Progress (Smart Merge)'}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">
                  Zero data loss
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
                <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 font-medium">XP</p>
                  <p className="text-xs font-bold text-slate-900">{progress.xp}</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 font-medium">Coins</p>
                  <p className="text-xs font-bold text-slate-900">{guestCoinsCount}</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 font-medium">Lessons</p>
                  <p className="text-xs font-bold text-slate-900">{guestLessonsCount}</p>
                </div>
                <div className="rounded-lg bg-white border border-slate-200/80 py-1.5 px-1">
                  <p className="text-[10px] text-slate-500 font-medium">Outfits</p>
                  <p className="text-xs font-bold text-slate-900">{guestOutfitsCount}</p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                {mode === 'link'
                  ? 'Creating an account keeps all your current XP, coins, completed lessons, and outfits.'
                  : 'Logging in merges your current guest XP, coins, lessons, and outfits with your cloud save.'}
              </p>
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
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Cat Nickname
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="account-nickname-input"
                      data-testid="account-nickname-input"
                      type="text"
                      maxLength={20}
                      value={nicknameInput}
                      onChange={(e) => setNicknameInput(e.target.value)}
                      placeholder="Choose your cat name"
                      autoComplete="nickname"
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="account-email-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-xl border border-slate-200 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="account-passcode-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Password (min 6 characters)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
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
                    className="w-full min-h-[44px] pl-9 pr-11 rounded-xl border border-slate-200 text-base sm:text-sm text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    data-testid="account-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center"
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
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Friend Referral Code (Optional · +{REFERRAL_NEWCOMER_COINS} Coins)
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
                      className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 font-mono text-xs uppercase text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  data-testid="account-error-msg"
                  className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}
              {statusMsg && (
                <p
                  role="status"
                  data-testid="account-status-msg"
                  className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
                >
                  {statusMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                data-testid="account-submit-btn"
                className="w-full min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {mode === 'link' ? (
                  <>
                    <Cloud className="w-4 h-4 text-emerald-400" />
                    {busy ? 'Creating Account...' : 'Create Account & Sync Progress'}
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 text-emerald-400" />
                    {busy ? 'Signing In...' : 'Log In & Merge Progress'}
                  </>
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
