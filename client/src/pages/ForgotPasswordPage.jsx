import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import api from '../api/client';
import { LandGuardSymbol } from '../components/BrandLogo';

export default function ForgotPasswordPage() {
    const location = useLocation();
    const wasLocked = Boolean(location.state?.accountLocked);
    const [email, setEmail] = useState(location.state?.email || '');
    const [status, setStatus] = useState('idle');
    const [errorMessage, setErrorMessage] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('loading');
        setErrorMessage('');

        try {
            await api.post('/auth/forgot-password', { email });
            setStatus('success');
        } catch (error) {
            setStatus('error');
            setErrorMessage(
                error.response?.data?.message ||
                'Something went wrong. Please check the email and try again.'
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
                            <h1 className="text-[#002147] text-2xl font-black mb-3">Check your inbox</h1>
                            <p className="text-slate-500 text-sm leading-relaxed mb-8">
                                If an account exists for <span className="font-bold text-[#002147]">{email}</span>, a password reset link has been generated.
                            </p>
                            <Link
                                to="/login"
                                className="w-full flex items-center justify-center bg-[#002147] hover:bg-[#003366] text-white font-bold py-3.5 px-6 rounded-xl transition-colors"
                            >
                                Return to Login
                            </Link>
                        </div>
                    ) : (
                        <div className="w-full flex flex-col items-center">
                            <h1 className="text-[#002147] text-2xl font-black text-center mb-3">
                                {wasLocked ? 'Unlock Your Account' : 'Forgot Password?'}
                            </h1>
                            <p className="text-slate-500 text-center text-sm leading-relaxed mb-6 max-w-xs mx-auto">
                                {wasLocked
                                    ? 'Your account was locked after 3 failed login attempts. Resetting your password will immediately unlock your account.'
                                    : 'Enter your registered email address and we will send you a link to reset your password.'}
                            </p>

                            {status === 'error' && (
                                <div className="w-full mb-5 p-4 bg-red-50 border border-red-200 text-red-600 text-sm font-semibold rounded-xl flex items-start gap-3">
                                    <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                                    <span>{errorMessage}</span>
                                </div>
                            )}

                            <form className="w-full flex flex-col gap-5" onSubmit={handleSubmit}>
                                <div className="flex flex-col gap-2">
                                    <label className="text-[#002147] text-sm font-bold" htmlFor="email">Email Address</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                                            <Mail size={20} />
                                        </span>
                                        <input
                                            className="w-full pl-11 pr-4 py-3.5 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                            id="email"
                                            name="email"
                                            placeholder="user@example.com"
                                            required
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            disabled={status === 'loading'}
                                        />
                                    </div>
                                </div>

                                <button
                                    className="group w-full flex items-center justify-center gap-2 bg-[#f0a800] hover:bg-[#d69500] disabled:opacity-70 text-[#002147] font-black py-4 px-6 rounded-xl shadow-md transition-all cursor-pointer"
                                    type="submit"
                                    disabled={status === 'loading'}
                                >
                                    {status === 'loading' ? (
                                        <>
                                            <Loader2 size={20} className="animate-spin" />
                                            <span>Sending...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Send Reset Link</span>
                                            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                                        </>
                                    )}
                                </button>
                            </form>

                            <div className="mt-8 pt-6 border-t border-[#e7e3da] w-full flex justify-center">
                                <Link
                                    to="/login"
                                    className="group flex items-center gap-2 text-slate-500 hover:text-[#002147] text-sm font-bold transition-colors"
                                >
                                    <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
                                    Back to Login
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
