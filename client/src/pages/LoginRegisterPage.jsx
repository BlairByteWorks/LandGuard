import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Check, Loader2 } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import BrandLogo from '../components/BrandLogo';

export default function LoginRegisterPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const { login, register } = useAuth();
    const { showToast } = useToast();

    const initialTab = location.state?.defaultTab === 'register' ? 'register' : 'login';
    const [tab, setTab] = useState(initialTab);

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [role, setRole] = useState('Buyer');

    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    const hasMinLength = password.length >= 8;
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);

    const activeClasses = 'bg-white text-[#002147] shadow-sm';
    const inactiveClasses = 'text-slate-500 hover:text-[#002147] bg-transparent shadow-none';

    const handleAuth = async (e) => {
        e.preventDefault();
        setErrorMessage('');
        setSuccessMessage('');

        if (tab === 'register') {
            if (!hasMinLength || !hasUpper || !hasLower || !hasNumber) {
                setErrorMessage('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
                return;
            }
            if (password !== confirmPassword) {
                setErrorMessage('Passwords do not match.');
                return;
            }

            setIsSubmitting(true);
            try {
                await register({ name, email, password, role });
                setSuccessMessage('Registration successful! Please sign in with your new account.');
                showToast('Account created! You can now sign in.', 'success');
                setTab('login');
                setPassword('');
                setConfirmPassword('');
            } catch (error) {
                setErrorMessage(
                    error.response?.data?.message || 'Unable to register. Please verify your details and try again.'
                );
            } finally {
                setIsSubmitting(false);
            }
            return;
        }

        setIsSubmitting(true);
        try {
            const userObj = await login(email, password);
            showToast(`Welcome back, ${userObj.name}!`, 'success');

            const returnTo = location.state?.from?.pathname;
            if (returnTo && returnTo !== '/login') {
                navigate(returnTo, { replace: true });
                return;
            }

            if (userObj.role === 'Seller') {
                navigate('/seller', { replace: true });
            } else if (userObj.role === 'Registrar') {
                navigate('/registrar', { replace: true });
            } else {
                navigate('/buyer', { replace: true });
            }
        } catch (error) {
            setErrorMessage(
                error.response?.data?.message || 'Cannot connect to server. Please check that the API is running.'
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="bg-[#f8f7f5] min-h-screen flex items-center justify-center p-4 font-sans">
            <main className="w-full max-w-[1060px] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col lg:flex-row min-h-[600px] border border-[#e7e3da]">
                <section className="lg:w-5/12 bg-[#002147] relative p-10 flex flex-col justify-between text-white overflow-hidden">
                    <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[#f0a800]/15 blur-3xl pointer-events-none" />
                    <Link to="/" className="relative z-10 flex items-center">
                        <BrandLogo theme="dark" size="lg" />
                    </Link>

                    <div className="relative z-10 my-auto py-12">
                        <span className="inline-block rounded-full bg-[#f0a800]/20 border border-[#f0a800]/30 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-[#f0a800] mb-4">
                            Kenya Land Registry Portal
                        </span>
                        <h2 className="text-3xl lg:text-4xl font-black leading-tight mb-4">
                            Secure Real Estate Verification
                        </h2>
                        <p className="text-slate-300 text-base leading-relaxed max-w-sm">
                            Sign in as a Buyer to generate Trust Reports, as a Seller to submit title deeds, or as an authorized Registrar to audit listings.
                        </p>
                    </div>

                    <div className="relative z-10 text-xs text-slate-400">
                        Protected by role-based access control &amp; Chain of Custody auditing.
                    </div>
                </section>

                <section className="lg:w-7/12 p-8 lg:p-14 bg-white flex flex-col justify-center relative">
                    <Link
                        to="/"
                        className="self-end mb-6 flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-[#002147] transition-colors"
                    >
                        <ArrowLeft size={16} /> Back to Home
                    </Link>

                    <div className="max-w-md mx-auto w-full">
                        <div className="flex p-1 bg-slate-100 rounded-xl mb-7">
                            <button
                                type="button"
                                className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all cursor-pointer ${tab === 'login' ? activeClasses : inactiveClasses}`}
                                onClick={() => { setTab('login'); setErrorMessage(''); setSuccessMessage(''); }}
                            >
                                Log In
                            </button>
                            <button
                                type="button"
                                className={`flex-1 py-3 text-sm font-bold rounded-lg transition-all cursor-pointer ${tab === 'register' ? activeClasses : inactiveClasses}`}
                                onClick={() => { setTab('register'); setErrorMessage(''); setSuccessMessage(''); }}
                            >
                                Register
                            </button>
                        </div>

                        {errorMessage && (
                            <div className="mb-5 p-4 bg-red-50 text-red-700 rounded-xl text-sm font-bold border border-red-200">
                                {errorMessage}
                            </div>
                        )}
                        {successMessage && (
                            <div className="mb-5 p-4 bg-green-50 text-green-700 rounded-xl text-sm font-bold border border-green-200">
                                {successMessage}
                            </div>
                        )}

                        {tab === 'login' ? (
                            <div className="space-y-5">
                                <div className="text-center mb-4">
                                    <h3 className="text-2xl font-black text-[#002147]">Welcome Back</h3>
                                    <p className="text-xs text-[#8d7f5e] mt-1">Sign in to access your LandGuard workspace</p>
                                </div>

                                <form className="space-y-4" onSubmit={handleAuth}>
                                    <label className="block">
                                        <span className="block text-sm font-bold text-[#002147] mb-1.5">Email Address</span>
                                        <input
                                            className="w-full px-4 py-3 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                            placeholder="Enter registered email address"
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                        />
                                    </label>

                                    <div className="block">
                                        <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-sm font-bold text-[#002147]">Password</span>
                                            <Link to="/forgot-password" className="text-xs font-bold text-[#d69500] hover:underline">
                                                Forgot password?
                                            </Link>
                                        </div>
                                        <div className="relative">
                                            <input
                                                className="w-full pl-4 pr-11 py-3 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                                placeholder="Enter your password"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#002147] cursor-pointer"
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            >
                                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full flex items-center justify-center gap-2 bg-[#f0a800] text-[#002147] font-black py-3.5 px-4 rounded-xl shadow-md hover:bg-[#d69500] transition-all disabled:opacity-70 cursor-pointer"
                                    >
                                        {isSubmitting && <Loader2 size={18} className="animate-spin" />}
                                        {isSubmitting ? 'Signing In...' : 'Sign In'}
                                    </button>
                                </form>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="text-center mb-3">
                                    <h3 className="text-2xl font-black text-[#002147]">Create Account</h3>
                                    <p className="text-xs text-[#8d7f5e] mt-1">Register as a Buyer or Property Seller</p>
                                </div>

                                <form className="space-y-3.5" onSubmit={handleAuth}>
                                    <label className="block">
                                        <span className="block text-sm font-bold text-[#002147] mb-1.5">Account Type</span>
                                        <select
                                            className="w-full px-4 py-3 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] font-semibold cursor-pointer"
                                            value={role}
                                            onChange={(e) => setRole(e.target.value)}
                                        >
                                            <option value="Buyer">Property Buyer (Search &amp; Verify)</option>
                                            <option value="Seller">Property Seller (List &amp; Upload Deeds)</option>
                                        </select>
                                    </label>

                                    <label className="block">
                                        <span className="block text-sm font-bold text-[#002147] mb-1.5">Full Name</span>
                                        <input
                                            className="w-full px-4 py-3 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                            placeholder="Enter your full name"
                                            type="text"
                                            required
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                        />
                                    </label>

                                    <label className="block">
                                        <span className="block text-sm font-bold text-[#002147] mb-1.5">Email Address</span>
                                        <input
                                            className="w-full px-4 py-3 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                            placeholder="you@example.com"
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                        />
                                    </label>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <label className="block">
                                            <span className="block text-sm font-bold text-[#002147] mb-1.5">Password</span>
                                            <div className="relative">
                                                <input
                                                    className="w-full pl-3.5 pr-10 py-3 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                                    placeholder="Min. 8 chars"
                                                    type={showPassword ? 'text' : 'password'}
                                                    required
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#002147] cursor-pointer"
                                                >
                                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </label>
                                        <label className="block">
                                            <span className="block text-sm font-bold text-[#002147] mb-1.5">Confirm</span>
                                            <input
                                                className="w-full px-3.5 py-3 bg-[#f8f7f5] border-2 border-[#e7e3da] rounded-xl focus:outline-none focus:border-[#f0a800] text-[#002147] transition-colors"
                                                placeholder="Confirm password"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                            />
                                        </label>
                                    </div>

                                    <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold pt-1">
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
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full flex items-center justify-center gap-2 bg-[#f0a800] hover:bg-[#d69500] text-[#002147] font-black text-base py-3.5 px-4 rounded-xl shadow-md transition-all mt-2 disabled:opacity-70 cursor-pointer"
                                    >
                                        {isSubmitting && <Loader2 size={18} className="animate-spin" />}
                                        {isSubmitting ? 'Creating Account...' : 'Create Account'}
                                    </button>
                                </form>
                            </div>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}
