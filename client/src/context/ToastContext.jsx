import React, { useState, useCallback } from 'react';
import { CheckCircle, AlertTriangle, Info, XCircle, X } from 'lucide-react';
import { ToastContext } from './toastContextInstance';

const TOAST_STYLES = {
    success: {
        container: 'bg-white border-green-300 border-l-4 border-l-green-600 text-[#002147]',
        badge: 'bg-green-100 text-green-700',
        icon: CheckCircle
    },
    error: {
        container: 'bg-white border-red-300 border-l-4 border-l-red-600 text-[#002147]',
        badge: 'bg-red-100 text-red-700',
        icon: XCircle
    },
    warning: {
        container: 'bg-amber-50 border-amber-300 border-l-4 border-l-amber-500 text-[#002147]',
        badge: 'bg-amber-200/80 text-amber-800',
        icon: AlertTriangle
    },
    info: {
        container: 'bg-white border-slate-300 border-l-4 border-l-[#002147] text-[#002147]',
        badge: 'bg-blue-100 text-blue-700',
        icon: Info
    }
};

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const showToast = useCallback((message, type = 'info', duration = 4500) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
        if (duration > 0) {
            setTimeout(() => {
                dismissToast(id);
            }, duration);
        }
        return id;
    }, [dismissToast]);

    return (
        <ToastContext.Provider value={{ showToast, dismissToast }}>
            {children}
            <div className="no-print fixed top-5 left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2.5 max-w-md w-full px-4 pointer-events-none">
                {toasts.map((toast) => {
                    const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
                    const Icon = style.icon;
                    return (
                        <div
                            key={toast.id}
                            role="status"
                            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 shadow-2xl transition-all ${style.container}`}
                        >
                            <div className={`p-1.5 rounded-lg shrink-0 ${style.badge}`}>
                                <Icon size={18} />
                            </div>
                            <p className="text-sm font-semibold leading-snug flex-1 pt-0.5">{toast.message}</p>
                            <button
                                type="button"
                                onClick={() => dismissToast(toast.id)}
                                className="text-slate-400 hover:text-slate-700 p-0.5 rounded transition-colors cursor-pointer"
                                aria-label="Dismiss notification"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}
