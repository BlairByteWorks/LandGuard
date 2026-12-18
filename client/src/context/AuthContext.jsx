import React, { useState, useEffect, useCallback, useRef } from 'react';
import api, { setUnauthorizedHandler } from '../api/client';
import { AuthContext } from './authContextInstance';

const IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const WARNING_WINDOW_MS = 60 * 1000;
const LAST_ACTIVITY_KEY = 'lg_last_activity_at';
const SESSION_LOCK_KEY = 'lg_session_lock_info';

const readStoredLockInfo = () => {
    try {
        const raw = localStorage.getItem(SESSION_LOCK_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
        return null;
    }
};

const writeStoredLockInfo = (info) => {
    try {
        localStorage.setItem(SESSION_LOCK_KEY, JSON.stringify(info));
    } catch {
        // Ignore storage quota errors
    }
};

const clearStoredLockInfo = () => {
    try {
        localStorage.removeItem(SESSION_LOCK_KEY);
    } catch {
        // Ignore storage errors
    }
};

const readStoredUser = () => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('userRole');
    const name = localStorage.getItem('userName');
    const email = localStorage.getItem('userEmail');
    const id = localStorage.getItem('userId');

    if (!token || !role) return null;
    return {
        id: id || '',
        name: name && name !== 'undefined' && name !== 'null' ? name : role,
        email: email || '',
        role
    };
};

const isStoredSessionExpired = () => {
    const token = localStorage.getItem('token');
    if (!token) return false;
    const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
    if (!lastActivity) return true;
    return Date.now() - lastActivity >= IDLE_TIMEOUT_MS;
};

const removeStoredSessionKeys = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    localStorage.removeItem(LAST_ACTIVITY_KEY);
};

const buildBootSessionState = () => {
    const storedUser = readStoredUser();
    const storedToken = localStorage.getItem('token');

    if (storedToken && storedUser) {
        if (isStoredSessionExpired()) {
            const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
            const lockedAt = lastActivity ? Math.min(Date.now(), lastActivity + IDLE_TIMEOUT_MS) : Date.now();
            const fromPath = typeof window !== 'undefined' && window.location.pathname !== '/login'
                ? window.location.pathname
                : '';
            const lockInfo = {
                reason: 'inactivity',
                lockedAt,
                name: storedUser.name || '',
                role: storedUser.role || '',
                fromPath,
                modalDismissed: false
            };

            return {
                token: null,
                user: null,
                sessionLocked: true,
                lockedUserInfo: lockInfo,
                lockNotice: lockInfo,
                shouldPersistLock: true
            };
        }

        return {
            token: storedToken,
            user: storedUser,
            sessionLocked: false,
            lockedUserInfo: null,
            lockNotice: null,
            shouldPersistLock: false
        };
    }

    const savedLock = readStoredLockInfo();
    if (savedLock) {
        return {
            token: null,
            user: null,
            sessionLocked: !savedLock.modalDismissed,
            lockedUserInfo: savedLock,
            lockNotice: savedLock,
            shouldPersistLock: false
        };
    }

    return {
        token: null,
        user: null,
        sessionLocked: false,
        lockedUserInfo: null,
        lockNotice: null,
        shouldPersistLock: false
    };
};

export function AuthProvider({ children }) {
    const [bootState] = useState(() => buildBootSessionState());
    const [token, setToken] = useState(bootState.token);
    const [user, setUser] = useState(bootState.user);
    const [loading, setLoading] = useState(() => Boolean(bootState.token));
    const [sessionLocked, setSessionLocked] = useState(bootState.sessionLocked);
    const [lockedUserInfo, setLockedUserInfo] = useState(bootState.lockedUserInfo);
    const [lockNotice, setLockNotice] = useState(bootState.lockNotice);
    const [sessionWarning, setSessionWarning] = useState(false);
    const [warningSecondsLeft, setWarningSecondsLeft] = useState(60);
    const lastActivityRef = useRef(0);
    const sessionWarningRef = useRef(false);
    const userRef = useRef(bootState.user);
    const hasBootstrappedRef = useRef(false);

    const resetWarningState = useCallback(() => {
        sessionWarningRef.current = false;
        setSessionWarning(false);
        setWarningSecondsLeft(60);
    }, []);

    const clearSession = useCallback(() => {
        removeStoredSessionKeys();
        userRef.current = null;
        setToken(null);
        setUser(null);
        resetWarningState();
    }, [resetWarningState]);

    const persistSession = useCallback((nextToken, userObj) => {
        localStorage.setItem('token', nextToken);
        localStorage.setItem('userId', userObj.id || '');
        localStorage.setItem('userName', userObj.name || userObj.role || 'User');
        localStorage.setItem('userEmail', userObj.email || '');
        localStorage.setItem('userRole', userObj.role);
        const now = Date.now();
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        lastActivityRef.current = now;
        const nextUser = {
            id: userObj.id || '',
            name: userObj.name || userObj.role || 'User',
            email: userObj.email || '',
            role: userObj.role
        };
        userRef.current = nextUser;
        setToken(nextToken);
        setUser(nextUser);
        clearStoredLockInfo();
        setSessionLocked(false);
        setLockedUserInfo(null);
        setLockNotice(null);
        resetWarningState();
    }, [resetWarningState]);

    const extendSession = useCallback(() => {
        const now = Date.now();
        localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
        lastActivityRef.current = now;
        resetWarningState();
    }, [resetWarningState]);

    const lockSession = useCallback((reason = 'inactivity') => {
        const name = userRef.current?.name || localStorage.getItem('userName') || '';
        const role = userRef.current?.role || localStorage.getItem('userRole') || '';
        const lastActivity = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
        const fromPath = typeof window !== 'undefined' && window.location.pathname !== '/login'
            ? window.location.pathname
            : '';
        const lockedAt = reason === 'inactivity' && lastActivity
            ? Math.min(Date.now(), lastActivity + IDLE_TIMEOUT_MS)
            : Date.now();
        const lockInfo = {
            reason,
            lockedAt,
            name,
            role,
            fromPath,
            modalDismissed: false
        };

        writeStoredLockInfo(lockInfo);
        clearSession();
        setLockedUserInfo(lockInfo);
        setLockNotice(lockInfo);
        setSessionLocked(true);
    }, [clearSession]);

    const dismissSessionLock = useCallback((clearNotice = false) => {
        setSessionLocked(false);
        if (clearNotice === true) {
            clearStoredLockInfo();
            setLockedUserInfo(null);
            setLockNotice(null);
            return;
        }
        const current = readStoredLockInfo() || lockNotice || lockedUserInfo;
        if (current) {
            const next = { ...current, modalDismissed: true };
            writeStoredLockInfo(next);
            setLockedUserInfo(next);
            setLockNotice(next);
        }
    }, [lockNotice, lockedUserInfo]);

    const clearLockNotice = useCallback(() => {
        clearStoredLockInfo();
        setSessionLocked(false);
        setLockedUserInfo(null);
        setLockNotice(null);
    }, []);

    const refreshUser = useCallback(async () => {
        const storedToken = localStorage.getItem('token');
        if (!storedToken) {
            setLoading(false);
            return null;
        }
        if (isStoredSessionExpired()) {
            lockSession('inactivity');
            setLoading(false);
            return null;
        }
        try {
            const { data } = await api.get('/auth/me');
            persistSession(storedToken, data);
            return data;
        } catch {
            clearSession();
            return null;
        } finally {
            setLoading(false);
        }
    }, [clearSession, lockSession, persistSession]);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            if (localStorage.getItem('token')) {
                lockSession(isStoredSessionExpired() ? 'inactivity' : 'expired');
            } else {
                clearSession();
            }
        });
        return () => setUnauthorizedHandler(null);
    }, [clearSession, lockSession]);

    useEffect(() => {
        if (hasBootstrappedRef.current) return;
        hasBootstrappedRef.current = true;

        if (bootState.sessionLocked) {
            if (bootState.shouldPersistLock && bootState.lockedUserInfo) {
                writeStoredLockInfo(bootState.lockedUserInfo);
            }
            removeStoredSessionKeys();
        } else if (bootState.token) {
            refreshUser();
        } else {
            setLoading(false);
        }
    }, [bootState.lockedUserInfo, bootState.sessionLocked, bootState.shouldPersistLock, bootState.token, refreshUser]);

    // 5-minute inactivity auto-lock with 60-second cancelable countdown warning
    const checkIdleStatus = useCallback(() => {
        if (!localStorage.getItem('token') || !userRef.current) return;

        const latestStored = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || lastActivityRef.current || 0);
        if (!latestStored) {
            const now = Date.now();
            lastActivityRef.current = now;
            localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
            return;
        }

        const remainingMs = IDLE_TIMEOUT_MS - (Date.now() - latestStored);

        if (remainingMs <= 0) {
            lockSession('inactivity');
            return;
        }

        if (remainingMs <= WARNING_WINDOW_MS) {
            sessionWarningRef.current = true;
            setSessionWarning(true);
            setWarningSecondsLeft(Math.max(1, Math.ceil(remainingMs / 1000)));
        } else if (sessionWarningRef.current) {
            resetWarningState();
        }
    }, [lockSession, resetWarningState]);

    useEffect(() => {
        const handleStorage = (e) => {
            if (e.key === SESSION_LOCK_KEY) {
                if (e.newValue) {
                    const parsed = readStoredLockInfo();
                    if (parsed) {
                        userRef.current = null;
                        setToken(null);
                        setUser(null);
                        resetWarningState();
                        setLockedUserInfo(parsed);
                        setLockNotice(parsed);
                        setSessionLocked(!parsed.modalDismissed);
                    }
                } else {
                    setSessionLocked(false);
                    setLockedUserInfo(null);
                    setLockNotice(null);
                }
            } else if (e.key === 'token' && !e.newValue) {
                const savedLock = readStoredLockInfo();
                if (savedLock) {
                    userRef.current = null;
                    setToken(null);
                    setUser(null);
                    resetWarningState();
                    setLockedUserInfo(savedLock);
                    setLockNotice(savedLock);
                    setSessionLocked(!savedLock.modalDismissed);
                } else {
                    clearSession();
                }
            } else if (e.key === LAST_ACTIVITY_KEY && e.newValue) {
                lastActivityRef.current = Number(e.newValue) || Date.now();
                checkIdleStatus();
            }
        };

        window.addEventListener('storage', handleStorage);
        return () => window.removeEventListener('storage', handleStorage);
    }, [checkIdleStatus, clearSession, resetWarningState]);

    useEffect(() => {
        if (!token || !user) return undefined;

        const storedTs = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || 0);
        lastActivityRef.current = storedTs || Date.now();
        if (!storedTs) {
            localStorage.setItem(LAST_ACTIVITY_KEY, String(lastActivityRef.current));
        }

        let lastPersistWrite = 0;
        let lastPointer = { x: null, y: null };

        const recordActivity = (event) => {
            if (event && event.isTrusted === false) return;

            const now = Date.now();
            const latestStored = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || lastActivityRef.current || now);
            const remainingMs = IDLE_TIMEOUT_MS - (now - latestStored);

            if (remainingMs <= 0) {
                lockSession('inactivity');
                return;
            }

            // During the final 60-second warning window, require explicit "Stay Signed In" click
            if (sessionWarningRef.current || remainingMs <= WARNING_WINDOW_MS) {
                checkIdleStatus();
                return;
            }

            if (event?.type === 'mousemove') {
                if (lastPointer.x === null || lastPointer.y === null) {
                    lastPointer = { x: event.clientX, y: event.clientY };
                    return;
                }
                if (Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y) < 12) {
                    return;
                }
                lastPointer = { x: event.clientX, y: event.clientY };
            }

            lastActivityRef.current = now;
            if (now - lastPersistWrite >= 2000) {
                lastPersistWrite = now;
                localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                checkIdleStatus();
            }
        };

        const activityEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'];
        const listenerOptions = { capture: true, passive: true };
        activityEvents.forEach((evt) => document.addEventListener(evt, recordActivity, listenerOptions));
        window.addEventListener('focus', checkIdleStatus);
        window.addEventListener('pageshow', checkIdleStatus);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        const initialCheckId = window.setTimeout(checkIdleStatus, 0);
        const intervalId = window.setInterval(checkIdleStatus, 1000);

        return () => {
            activityEvents.forEach((evt) => document.removeEventListener(evt, recordActivity, listenerOptions));
            window.removeEventListener('focus', checkIdleStatus);
            window.removeEventListener('pageshow', checkIdleStatus);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.clearTimeout(initialCheckId);
            window.clearInterval(intervalId);
        };
    }, [token, user, checkIdleStatus, lockSession]);

    const login = useCallback(async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        const userObj = data.user || {
            id: '',
            name: data.name,
            email: data.email || email,
            role: data.role
        };
        persistSession(data.token, userObj);
        return userObj;
    }, [persistSession]);

    const register = useCallback(async ({ name, email, password, role }) => {
        const { data } = await api.post('/auth/register', { name, email, password, role });
        return data;
    }, []);

    const logout = useCallback(() => {
        clearStoredLockInfo();
        clearSession();
        setSessionLocked(false);
        setLockedUserInfo(null);
        setLockNotice(null);
    }, [clearSession]);

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                isAuthenticated: Boolean(token && user),
                loading,
                sessionLocked,
                lockedUserInfo,
                lockNotice,
                sessionWarning,
                warningSecondsLeft,
                idleTimeoutMinutes: 5,
                extendSession,
                dismissSessionLock,
                clearLockNotice,
                checkIdleStatus,
                login,
                register,
                logout,
                refreshUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
