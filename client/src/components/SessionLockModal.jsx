import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Clock, Lock, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { LandGuardSymbol } from './BrandLogo';

const PUBLIC_PATHS = new Set(['/', '/about', '/help', '/contact']);
const RING_RADIUS = 58;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatCountdown(seconds) {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatRoleLabel(role) {
    if (!role) return 'Member';
    const map = {
        buyer: 'Buyer',
        seller: 'Seller',
        registrar: 'Registrar',
        admin: 'Chief Land Registrar'
    };
    return map[String(role).toLowerCase()] || String(role);
}

function formatLockTime(ts) {
    if (!ts) return '';
    try {
        return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
        return '';
    }
}

export default function SessionLockModal() {
    const {
        user,
        sessionLocked,
        lockedUserInfo,
        lockNotice,
        sessionWarning,
        warningSecondsLeft,
        extendSession,
        dismissSessionLock,
        checkIdleStatus,
        logout
    } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const timerId = window.setTimeout(checkIdleStatus, 0);
        return () => window.clearTimeout(timerId);
    }, [location.pathname, checkIdleStatus]);

    if (!sessionLocked && !sessionWarning) return null;

    const isPublicRoute = PUBLIC_PATHS.has(location.pathname);

    if (!sessionLocked && sessionWarning) {
        const clampedSeconds = Math.max(0, Number(warningSecondsLeft) || 0);
        const ratio = Math.min(1, Math.max(0, clampedSeconds / 60));
        const dashOffset = RING_CIRCUMFERENCE * (1 - ratio);
        const isUrgent = clampedSeconds <= 15;
        const ringColor = isUrgent ? '#dc2626' : '#f0a800';

        const handleLogoutNow = () => {
            logout();
            navigate('/login', { replace: true });
        };

        return (
            <div
                className="fixed inset-0 z-[2200] flex items-center justify-center bg-[#002147]/80 p-4 backdrop-blur-md"
                role="dialog"
                aria-modal="true"
                aria-labelledby="session-warning-title"
            >
                <div className="w-full max-w-[420px] overflow-hidden rounded-3xl border border-white/15 bg-white shadow-[0_28px_80px_-16px_rgba(0,18,40,0.65)]">
                    <div className="flex items-center justify-between bg-[#002147] px-6 py-4">
                        <div className="flex items-center gap-2.5">
                            <LandGuardSymbol size={24} variant="dark" />
                            <span className="text-xs font-semibold tracking-wider text-white uppercase">
                                LandGuard Security
                            </span>
                        </div>
                        <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase ${
                                isUrgent
                                    ? 'bg-red-500/20 text-red-200 ring-1 ring-red-400/40'
                                    : 'bg-[#f0a800]/15 text-[#f0a800] ring-1 ring-[#f0a800]/35'
                            }`}
                        >
                            <span
                                className={`h-1.5 w-1.5 rounded-full animate-pulse ${
                                    isUrgent ? 'bg-red-400' : 'bg-[#f0a800]'
                                }`}
                            />
                            Auto-Lock Active
                        </span>
                    </div>

                    <div className="px-7 pt-7 pb-7 text-center">
                        <div className="relative mx-auto flex h-[148px] w-[148px] items-center justify-center">
                            <svg
                                viewBox="0 0 140 140"
                                className="h-full w-full -rotate-90"
                                aria-hidden="true"
                            >
                                <circle
                                    cx="70"
                                    cy="70"
                                    r={RING_RADIUS}
                                    fill="none"
                                    stroke="#eef1f5"
                                    strokeWidth="8"
                                />
                                <circle
                                    cx="70"
                                    cy="70"
                                    r={46}
                                    fill="none"
                                    stroke="rgba(0, 33, 71, 0.1)"
                                    strokeWidth="1.5"
                                    strokeDasharray="2 5"
                                />
                                <circle
                                    cx="70"
                                    cy="70"
                                    r={RING_RADIUS}
                                    fill="none"
                                    stroke={ringColor}
                                    strokeWidth="8"
                                    strokeLinecap="round"
                                    strokeDasharray={RING_CIRCUMFERENCE}
                                    strokeDashoffset={dashOffset}
                                    style={{
                                        transition: 'stroke-dashoffset 0.7s linear, stroke 0.3s ease'
                                    }}
                                />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span
                                    className={`font-mono text-3xl font-extrabold tracking-tight tabular-nums ${
                                        isUrgent ? 'text-red-600' : 'text-[#002147]'
                                    }`}
                                >
                                    {formatCountdown(clampedSeconds)}
                                </span>
                                <span className="mt-0.5 text-[10px] font-bold tracking-[0.18em] text-[#64748b] uppercase">
                                    Remaining
                                </span>
                            </div>
                        </div>

                        <h2
                            id="session-warning-title"
                            className="mt-4 text-xl font-bold tracking-tight text-[#002147]"
                        >
                            Session Expiring Soon
                        </h2>

                        {user && (
                            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#e7e3da] bg-[#f8f7f4] px-3 py-1 text-xs font-medium text-[#334155]">
                                <span className="font-semibold text-[#002147]">
                                    {user.name || 'Signed-in User'}
                                </span>
                                <span className="text-[#94a3b8]">•</span>
                                <span className="text-[#64748b]">{formatRoleLabel(user.role)}</span>
                            </div>
                        )}

                        <p className="mt-3 text-sm leading-relaxed text-[#4b5563]">
                            Your workspace will lock automatically when the timer ends to protect land registry records.
                        </p>

                        <div className="mt-6 grid grid-cols-5 gap-3">
                            <button
                                type="button"
                                onClick={handleLogoutNow}
                                className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] px-3 py-2.5 text-sm font-semibold text-[#475569] transition hover:bg-[#f1f5f9] hover:text-[#002147]"
                            >
                                <LogOut className="h-4 w-4" />
                                Log Out
                            </button>
                            <button
                                type="button"
                                onClick={extendSession}
                                className="col-span-3 inline-flex items-center justify-center gap-2 rounded-xl bg-[#002147] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#00326b]"
                            >
                                <ShieldCheck className="h-4 w-4 text-[#f0a800]" />
                                Stay Signed In
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const lockDetails = lockedUserInfo || lockNotice;
    const isInactivity = lockDetails?.reason !== 'expired';
    const lockedTime = formatLockTime(lockDetails?.lockedAt);

    const handleReAuthenticate = () => {
        dismissSessionLock(false);
        const fromTarget =
            location.pathname !== '/login'
                ? location
                : lockDetails?.fromPath
                    ? { pathname: lockDetails.fromPath }
                    : undefined;
        navigate('/login', {
            replace: true,
            state: {
                sessionExpired: true,
                from: fromTarget
            }
        });
    };

    const handleStayOnPublicPage = () => {
        dismissSessionLock(true);
    };

    return (
        <div
            className="fixed inset-0 z-[2200] flex items-center justify-center bg-[#002147]/80 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="session-lock-title"
        >
            <div className="w-full max-w-[420px] overflow-hidden rounded-3xl border border-white/15 bg-white shadow-[0_28px_80px_-16px_rgba(0,18,40,0.65)]">
                <div className="flex items-center justify-between bg-[#002147] px-6 py-4">
                    <div className="flex items-center gap-2.5">
                        <LandGuardSymbol size={24} variant="dark" />
                        <span className="text-xs font-semibold tracking-wider text-white uppercase">
                            LandGuard Security
                        </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0a800]/15 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#f0a800] uppercase ring-1 ring-[#f0a800]/35">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#f0a800]" />
                        {isInactivity ? 'Inactivity Timeout' : 'Session Expired'}
                    </span>
                </div>

                <div className="px-7 pt-7 pb-7 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#002147] text-[#f0a800] shadow-lg ring-4 ring-[#002147]/10">
                        <Lock className="h-7 w-7" />
                    </div>

                    <h2
                        id="session-lock-title"
                        className="mt-4 text-xl font-bold tracking-tight text-[#002147]"
                    >
                        {isInactivity ? 'Signed Out for Inactivity' : 'Session Expired'}
                    </h2>

                    {(lockDetails?.name || lockDetails?.role) && (
                        <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#e7e3da] bg-[#f8f7f4] px-3 py-1 text-xs font-medium text-[#334155]">
                            <span className="font-semibold text-[#002147]">
                                {lockDetails.name || 'Signed-in User'}
                            </span>
                            {lockDetails.role && (
                                <>
                                    <span className="text-[#94a3b8]">•</span>
                                    <span className="text-[#64748b]">
                                        {formatRoleLabel(lockDetails.role)}
                                    </span>
                                </>
                            )}
                        </div>
                    )}

                    <div className="mt-4 rounded-2xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3.5 text-left">
                        <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-amber-900 uppercase">
                                <Clock className="h-3.5 w-3.5 text-amber-700" />
                                Why You Were Signed Out
                            </span>
                            {lockedTime && (
                                <span className="text-[11px] font-semibold text-amber-800/80">
                                    Locked at {lockedTime}
                                </span>
                            )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-amber-950/90">
                            {isInactivity
                                ? 'You were away or inactive for more than 5 minutes. To protect land registry records on unattended devices, LandGuard automatically ended your session.'
                                : 'Your active authentication session expired and needs re-verification before you can continue.'}
                        </p>
                    </div>

                    <div className="mt-6 flex flex-col gap-2.5">
                        <button
                            type="button"
                            onClick={handleReAuthenticate}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#002147] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#00326b]"
                        >
                            <LogIn className="h-4 w-4 text-[#f0a800]" />
                            Log Back In
                        </button>

                        {isPublicRoute && (
                            <button
                                type="button"
                                onClick={handleStayOnPublicPage}
                                className="inline-flex w-full items-center justify-center rounded-xl border border-[#e5e7eb] bg-[#f9fafb] px-4 py-2.5 text-xs font-semibold text-[#475569] transition hover:bg-[#f1f5f9] hover:text-[#002147]"
                            >
                                Continue signed out on public page
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
