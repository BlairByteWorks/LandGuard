import React, { useState, useEffect, useCallback } from 'react';
import api, { setUnauthorizedHandler } from '../api/client';
import { AuthContext } from './authContextInstance';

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

export function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem('token'));
    const [user, setUser] = useState(() => readStoredUser());
    const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

    const clearSession = useCallback(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('userName');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userRole');
        setToken(null);
        setUser(null);
    }, []);

    const persistSession = useCallback((nextToken, userObj) => {
        localStorage.setItem('token', nextToken);
        localStorage.setItem('userId', userObj.id || '');
        localStorage.setItem('userName', userObj.name || userObj.role || 'User');
        localStorage.setItem('userEmail', userObj.email || '');
        localStorage.setItem('userRole', userObj.role);
        setToken(nextToken);
        setUser({
            id: userObj.id || '',
            name: userObj.name || userObj.role || 'User',
            email: userObj.email || '',
            role: userObj.role
        });
    }, []);

    const refreshUser = useCallback(async () => {
        const storedToken = localStorage.getItem('token');
        if (!storedToken) {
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
    }, [clearSession, persistSession]);

    useEffect(() => {
        setUnauthorizedHandler(() => {
            clearSession();
        });
        if (localStorage.getItem('token')) {
            refreshUser();
        } else {
            setLoading(false);
        }
        return () => setUnauthorizedHandler(null);
    }, [clearSession, refreshUser]);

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
        clearSession();
    }, [clearSession]);

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                isAuthenticated: Boolean(token && user),
                loading,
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
