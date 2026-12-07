import React, { useState } from 'react';
import { CheckCircle2, Cloud, KeyRound, LogIn, Mail, RefreshCw, X } from 'lucide-react';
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
  onAccountLinked: (account: LinkedAccountSummary, token: string) => void;
  onAccountLoaded: (
    account: LinkedAccountSummary,
    token: string,
    loadedProgress: UserProgress
  ) => void;
  onSyncNow: () => Promise<boolean>;
  onSignOut: () => void;
}

export const AccountSyncModal: React.FC<AccountSyncModalProps> = ({
  isOpen,
  onClose,
  playerId,
  nickname,
  progress,
  linkedAccount,
  onAccountLinked,
  onAccountLoaded,
  onSyncNow,
  onSignOut,
}) => {
  const [mode, setMode] = useState<'link' | 'login'>('link');
  const [email, setEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/account/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          passcode,
          playerId,
          nickname,
          progress,
        }),
      });
      const data = (await res.json()) as {
        account?: LinkedAccountSummary;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.account || !data.token) {
        setError(data.error ?? 'Could not link account right now.');
      } else {
        onAccountLinked(data.account, data.token);
        setStatusMsg('Email linked! Your XP, coins, lessons, and outfits are now backed up.');
        setPasscode('');
      }
    } catch {
      setError('Network error while linking account.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/account/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, passcode }),
      });
      const data = (await res.json()) as {
        account?: LinkedAccountSummary;
        token?: string;
        progress?: UserProgress;
        error?: string;
      };
      if (!res.ok || !data.account || !data.token || !data.progress) {
        setError(data.error ?? 'Email or passcode did not match.');
      } else {
        onAccountLoaded(data.account, data.token, data.progress);
        setStatusMsg('Signed in! Progress and outfit purchases loaded onto this device.');
        setPasscode('');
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
      aria-label="Optional Account Sync"
      data-testid="account-sync-modal"
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/45 p-3 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Cloud className="w-5 h-5 text-emerald-600" />
              Save Across Devices (Optional)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Play as a guest anytime — or link an email so XP, lessons, coins, and cat outfits sync across devices.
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
              <span>Linked to {linkedAccount.email}</span>
            </div>
            <p className="text-xs text-slate-600">
              Nickname: <strong>{linkedAccount.nickname}</strong> · Last synced:{' '}
              {new Date(linkedAccount.lastSyncedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            {statusMsg && (
              <p className="text-xs font-medium text-emerald-800">{statusMsg}</p>
            )}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const ok = await onSyncNow();
                  setBusy(false);
                  setStatusMsg(ok ? 'Synced latest progress & outfits!' : 'Could not sync right now.');
                }}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync Progress Now
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center"
              >
                Switch to Guest Mode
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
                className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                  mode === 'link'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Link Email
              </button>
              <button
                type="button"
                data-testid="account-tab-login"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setStatusMsg(null);
                }}
                className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Load Existing Save
              </button>
            </div>

            <form
              onSubmit={mode === 'link' ? handleLinkSubmit : handleLoginSubmit}
              className="space-y-3"
            >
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
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="account-passcode-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Save Passcode (min 6 characters)
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="account-passcode-input"
                    data-testid="account-passcode-input"
                    type="password"
                    required
                    minLength={6}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Choose or enter passcode"
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
              {statusMsg && (
                <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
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
                    {busy ? 'Saving...' : 'Save Guest Progress & Outfits'}
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4 text-emerald-400" />
                    {busy ? 'Loading...' : 'Restore My Account'}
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
