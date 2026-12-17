import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, UserCircle, LogOut, LayoutDashboard, Landmark, SearchCheck } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import BrandLogo from './BrandLogo';

const getDashboardInfo = (role) => {
    if (role === 'Seller') return { to: '/seller', label: 'Seller Dashboard', icon: LayoutDashboard };
    if (role === 'Registrar') return { to: '/registrar', label: 'Registrar Console', icon: Landmark };
    return { to: '/buyer', label: 'Buyer Dashboard', icon: SearchCheck };
};

const VALID_NAV_THEMES = new Set(['navy', 'alabaster', 'white']);

export default function Navbar({ overlay = false }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [navTheme, setNavTheme] = useState('white');
    const [isAtTop, setIsAtTop] = useState(true);
    const headerRef = useRef(null);

    const { isAuthenticated, user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        let rafId = null;
        let ticking = false;

        const detectTheme = () => {
            const scrollY = window.scrollY;
            setIsAtTop(scrollY < 8);

            const headerRect = headerRef.current?.getBoundingClientRect();
            const probeY = overlay
                ? Math.round((headerRect ? headerRect.top : 0) + (headerRect ? headerRect.height : 72) / 2)
                : (headerRect ? headerRect.bottom : 72) + 4;
            const sections = document.querySelectorAll('[data-nav-theme]');

            let matched = '';
            for (const el of sections) {
                const rect = el.getBoundingClientRect();
                if (rect.top <= probeY && rect.bottom > probeY) {
                    matched = el.getAttribute('data-nav-theme') || '';
                    break;
                }
            }

            if (!matched && scrollY < 8 && sections.length > 0) {
                matched = sections[0].getAttribute('data-nav-theme') || '';
            }

            setNavTheme(VALID_NAV_THEMES.has(matched) ? matched : 'white');
        };

        const scheduleDetect = () => {
            if (ticking) return;
            ticking = true;
            rafId = window.requestAnimationFrame(() => {
                ticking = false;
                detectTheme();
            });
        };

        rafId = window.requestAnimationFrame(detectTheme);
        window.addEventListener('scroll', scheduleDetect, { passive: true });
        window.addEventListener('resize', scheduleDetect, { passive: true });

        return () => {
            window.removeEventListener('scroll', scheduleDetect);
            window.removeEventListener('resize', scheduleDetect);
            if (rafId !== null) window.cancelAnimationFrame(rafId);
        };
    }, [location.pathname, overlay]);

    const handleLogout = () => {
        logout();
        setMobileOpen(false);
        navigate('/');
    };

    const dashboard = user ? getDashboardInfo(user.role) : null;
    const isNavy = navTheme === 'navy';

    const headerPositionClass = overlay ? 'fixed top-0 inset-x-0 z-50' : 'sticky top-0 z-50';

    const headerSurfaceClass = isAtTop
        ? 'bg-transparent border-transparent'
        : isNavy
            ? 'bg-[#002147]/55 backdrop-blur-md border-white/15 shadow-sm'
            : navTheme === 'alabaster'
                ? 'bg-[#f8f7f5]/65 backdrop-blur-md border-[#e7e3da]/70 shadow-sm'
                : 'bg-white/65 backdrop-blur-md border-[#e7e3da]/70 shadow-sm';

    const navLinkClass = ({ isActive }) => {
        if (isNavy) {
            return `text-sm font-bold transition-colors ${
                isActive ? 'text-[#f0a800]' : 'text-slate-100 hover:text-[#f0a800]'
            }`;
        }
        return `text-sm font-bold transition-colors ${
            isActive ? 'text-[#d69500]' : 'text-[#002147] hover:text-[#d69500]'
        }`;
    };

    const mobileLinkClass = ({ isActive }) => {
        if (isNavy) {
            return `rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
                isActive ? 'bg-white/10 text-[#f0a800]' : 'text-slate-100 hover:bg-white/10'
            }`;
        }
        return `rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
            isActive ? 'bg-[#f8f7f5] text-[#d69500]' : 'text-[#002147] hover:bg-[#f8f7f5]'
        }`;
    };

    return (
        <header
            ref={headerRef}
            className={`no-print ${headerPositionClass} border-b transition-all duration-300 ease-out ${headerSurfaceClass}`}
        >
            <div className="flex w-full items-center justify-between px-5 py-3.5 sm:px-8 lg:px-12">
                <Link to="/" className="flex items-center" onClick={() => setMobileOpen(false)}>
                    <BrandLogo
                        theme={isNavy ? 'dark' : 'light'}
                        transparentDark={isNavy}
                        size="md"
                    />
                </Link>

                <nav className="hidden items-center gap-8 md:flex">
                    <NavLink to="/" end className={navLinkClass}>Home</NavLink>
                    <NavLink to="/about" className={navLinkClass}>About</NavLink>
                    <NavLink to="/help" className={navLinkClass}>Help Center</NavLink>
                    <NavLink to="/contact" className={navLinkClass}>Contact</NavLink>
                </nav>

                <div className="hidden items-center gap-3 md:flex">
                    {isAuthenticated && user && dashboard ? (
                        <>
                            <Link
                                to={dashboard.to}
                                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black shadow-sm transition-colors ${
                                    isNavy
                                        ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                                        : 'bg-[#002147] text-white hover:bg-[#003366]'
                                }`}
                            >
                                <dashboard.icon size={15} className="text-[#f0a800]" />
                                {dashboard.label}
                            </Link>
                            <div
                                className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 transition-colors ${
                                    isNavy
                                        ? 'border-white/15 bg-white/10 text-white'
                                        : 'border-[#e7e3da] bg-white/75 text-[#002147]'
                                }`}
                            >
                                <UserCircle size={18} className={isNavy ? 'text-[#f0a800]' : 'text-[#002147]'} />
                                <span className="max-w-[130px] truncate text-sm font-bold">
                                    {user.name}
                                </span>
                                <span
                                    className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                                        isNavy
                                            ? 'bg-[#f0a800] text-[#002147]'
                                            : 'bg-[#f0a800]/20 text-[#002147]'
                                    }`}
                                >
                                    {user.role}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition-colors ${
                                    isNavy
                                        ? 'text-red-300 hover:bg-white/10 hover:text-red-200'
                                        : 'text-red-600 hover:bg-red-50'
                                }`}
                            >
                                <LogOut size={16} />
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className={`px-4 py-2 text-sm font-bold transition-colors ${
                                    isNavy
                                        ? 'text-slate-100 hover:text-[#f0a800]'
                                        : 'text-[#002147] hover:text-[#d69500]'
                                }`}
                            >
                                Login
                            </Link>
                            <Link
                                to="/login"
                                state={{ defaultTab: 'register' }}
                                className="flex items-center justify-center rounded-xl bg-[#f0a800] px-5 py-2.5 text-sm font-black text-[#002147] shadow-sm transition-all hover:bg-[#d69500]"
                            >
                                Get Started
                            </Link>
                        </>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    className={`flex cursor-pointer items-center justify-center rounded-lg border p-2 transition-colors md:hidden ${
                        isNavy
                            ? 'border-white/20 text-white hover:bg-white/10'
                            : 'border-[#e7e3da] text-[#002147]'
                    }`}
                    aria-label="Toggle navigation menu"
                >
                    {mobileOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            {mobileOpen && (
                <div
                    className={`space-y-3 border-t px-5 py-4 shadow-lg backdrop-blur-md transition-colors md:hidden ${
                        isNavy
                            ? 'border-white/10 bg-[#002147]/95 text-white'
                            : 'border-[#e7e3da] bg-white/95 text-[#002147]'
                    }`}
                >
                    <div className="flex flex-col space-y-2">
                        <NavLink to="/" end onClick={() => setMobileOpen(false)} className={mobileLinkClass}>Home</NavLink>
                        <NavLink to="/about" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>About</NavLink>
                        <NavLink to="/help" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>Help Center</NavLink>
                        <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>Contact Us</NavLink>
                    </div>

                    <div
                        className={`flex flex-col gap-2 border-t pt-3 ${
                            isNavy ? 'border-white/10' : 'border-[#e7e3da]'
                        }`}
                    >
                        {isAuthenticated && user && dashboard ? (
                            <>
                                <div
                                    className={`flex items-center justify-between rounded-lg px-3 py-2 ${
                                        isNavy ? 'bg-white/10' : 'bg-[#f8f7f5]'
                                    }`}
                                >
                                    <span className="text-sm font-bold">{user.name}</span>
                                    <span
                                        className={`rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                                            isNavy
                                                ? 'bg-[#f0a800] text-[#002147]'
                                                : 'bg-[#f0a800]/20 text-[#002147]'
                                        }`}
                                    >
                                        {user.role}
                                    </span>
                                </div>
                                <Link
                                    to={dashboard.to}
                                    onClick={() => setMobileOpen(false)}
                                    className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold ${
                                        isNavy
                                            ? 'border border-white/20 bg-white/15 text-white'
                                            : 'bg-[#002147] text-white'
                                    }`}
                                >
                                    <dashboard.icon size={16} className="text-[#f0a800]" />
                                    {dashboard.label}
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold ${
                                        isNavy
                                            ? 'border-red-400/30 bg-red-500/10 text-red-200'
                                            : 'border-red-200 bg-red-50 text-red-600'
                                    }`}
                                >
                                    <LogOut size={16} />
                                    Logout
                                </button>
                            </>
                        ) : (
                            <div className="grid grid-cols-2 gap-3">
                                <Link
                                    to="/login"
                                    onClick={() => setMobileOpen(false)}
                                    className={`flex items-center justify-center rounded-lg border py-2.5 text-sm font-bold ${
                                        isNavy
                                            ? 'border-white/20 text-white'
                                            : 'border-[#e7e3da] text-[#002147]'
                                    }`}
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/login"
                                    state={{ defaultTab: 'register' }}
                                    onClick={() => setMobileOpen(false)}
                                    className="flex items-center justify-center rounded-lg bg-[#f0a800] py-2.5 text-sm font-black text-[#002147]"
                                >
                                    Get Started
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
