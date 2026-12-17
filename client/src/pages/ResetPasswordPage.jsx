import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Lock, ArrowRight, Loader2, CheckCircle, AlertTriangle, Check } from 'lucide-react';
import api from '../api/client';
import { LandGuardSymbol } from '../components/BrandLogo';

export default function ResetPasswordPage() {
    const { token } = useParams();
    const navigate = useNavigate();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [status, setStatus] = useState('idle');
    const [errorMessage, setErrorMessage] = useState('');

    const hasMinLength = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMessage('');

        if (!hasMinLength || !hasUpper || !hasLower || !hasNumber) {
            setStatus('error');
            setErrorMessage('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
            return;
        }

        if (password !== confirmPassword) {
            setStatus('error');
            setErrorMessage('Passwords do not match.');
            return;
        }

        setStatus('loading');
        try {
            await api.post('/auth/reset-password', {
                token,
                newPassword: password
            });
            setStatus('success');
            setTimeout(() => {
                navigate('/login');
            }, 3000);
        } catch (error) {
            setStatus('error');
            setErrorMessage(
                error.response?.data?.message ||
                'Failed to reset password. The link may have expired.'
            );
        }
    };

    return (
        <div className="min-h-screen bg-[#f8f7f5] flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-[480px] bg-white rounded-2xl shadow-xl border border-[#e7e3da] overflow-hidden relative">
                <div className="p-8 sm:p-10 flex flex-col items-center">
                    <div className="mb-6 flex items-center justify-center">
                        {status === 'success' ? (
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-green-600 shadow-sm">
                                <CheckCircle size={36} />
                            </div>
                        ) : (
                            <LandGuardSymbol variant="tile" size={64} className="shadow-md rounded-2xl" />
                        )}
                    </div>

                    {status === 'success' ? (
                        <div className="text-center w-full">
                            <h1 className="text-[#002147] text-2xl font-black mb-3">Password Reset!</h1>
                            <p className="text-slate-500 text-sm leading-relaxed mb-8">
                                Your password has been updated. You can now sign in with your new credentials.
                            </p>
                            <Link
                                to="/login"
                                className="w-full flex items-center justify-center bg-[#f0a800] hover:bg-[#d69500] text-[#002147] font-black py-3.5 px-6 rounded-xl transition-colors shadow-sm"
                            >
                                Proceed to Login
                            </Link>
                            <p className="text-xs text-slate-400 mt-4">Redirecting automatically...</p>
                        </div>
                    ) : (
                        <div className="w-full flex flex-col items-center">
                            <h1 className="text-[#002147] text-2xl font-black text-center mb-3">Create New Password</h1>
                            <p className="text-slate-500 text-center text-sm leading-relaxed mb-6 max-w-xs mx-auto">
                                Enter a strong new password for your LandGuard account.
                            </p>

                            {status === 'error' && (
                                <div className="w-full mb-5 p-4 bg-red-50 border border-red-200 text-red-600 text-sm font-semibold rounded-xl flex items-start gap-3">
                                    <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                                    <span>{errorMessage}</span>
                                </div>
                            )}

                            <form className="w-full flex flex-col gap-4" onSubmit={handleSubmit}>
                                <div className="flex flex-col gap-2">
                                    <label className="text-[#002147] text-sm font-bold" htmlFor="password">New Password</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                            <Lock size={20} />
                                        </span>
                                        <input
                                            className="w-full pl-11 pr-4 py-3.5 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                            id="password"
                                            placeholder="••••••••"
                                            required
                                            type="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            disabled={status === 'loading'}
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col gap-2">
                                    <label className="text-[#002147] text-sm font-bold" htmlFor="confirmPassword">Confirm Password</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                            <Lock size={20} />
                                        </span>
                                        <input
                                            className="w-full pl-11 pr-4 py-3.5 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                            id="confirmPassword"
                                            placeholder="••••••••"
                                            required
                                            type="password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            disabled={status === 'loading'}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
                                    <span className={`flex items-center gap-1 ${hasMinLength ? 'text-green-600' : 'text-slate-400'}`}>
                                        <Check size={12} /> 8+ characters
                                    </span>
                                    <span className={`flex items-center gap-1 ${hasUpper ? 'text-green-600' : 'text-slate-400'}`}>
                                        <Check size={12} /> Uppercase letter
                                    </span>
                                    <span className={`flex items-center gap-1 ${hasLower ? 'text-green-600' : 'text-slate-400'}`}>
                                        <Check size={12} /> Lowercase letter
                                    </span>
                                    <span className={`flex items-center gap-1 ${hasNumber ? 'text-green-600' : 'text-slate-400'}`}>
                                        <Check size={12} /> Number (0-9)
                                    </span>
                                </div>

                                <button
                                    className="group w-full flex items-center justify-center gap-2 bg-[#f0a800] hover:bg-[#d69500] disabled:opacity-70 text-[#002147] font-black py-4 px-6 rounded-xl shadow-md transition-all mt-2 cursor-pointer"
                                    type="submit"
                                    disabled={status === 'loading'}
                                >
                                    {status === 'loading' ? (
                                        <>
                                            <Loader2 size={20} className="animate-spin" />
                                            <span>Updating...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Reset Password</span>
                                            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
