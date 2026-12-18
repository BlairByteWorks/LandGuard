import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function ProtectedRoute({ children, allowedRoles }) {
    const { isAuthenticated, user, loading, sessionLocked, lockNotice } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="min-h-screen bg-[#f8f7f5] flex flex-col items-center justify-center">
                <Loader2 size={40} className="animate-spin text-[#002147] mb-3" />
                <p className="text-sm font-bold text-[#002147]">Verifying session...</p>
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        if (sessionLocked) {
            return <div className="min-h-screen bg-[#002147]" aria-hidden="true" />;
        }
        return <Navigate to="/login" state={{ from: location, sessionExpired: Boolean(lockNotice) }} replace />;
    }

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        if (user.role === 'Seller') return <Navigate to="/seller" replace />;
        if (user.role === 'Registrar') return <Navigate to="/registrar" replace />;
        return <Navigate to="/buyer" replace />;
    }

    return children;
}
