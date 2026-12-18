import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
    Menu,
    X,
    ChevronDown,
    HelpCircle,
    LogOut,
    LayoutDashboard,
    Landmark,
    SearchCheck,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import BrandLogo from './BrandLogo';

const getDashboardInfo = (role) => {
    if (role === 'Seller') {
        return { to: '/seller', label: 'Seller Dashboard', shortLabel: 'Seller Portal', icon: LayoutDashboard };
    }
    if (role === 'Registrar') {
        return { to: '/registrar', label: 'Registrar Console', shortLabel: 'Registrar Console', icon: Landmark };
    }
    return { to: '/buyer', label: 'Buyer Dashboard', shortLabel: 'Buyer Portal', icon: SearchCheck };
};

const getUserInitials = (name, role) => {
    const source = String(name || role || 'U').trim();
    if (!source) return 'U';
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
};

const getRoleLabel = (role) => {
    if (role === 'Registrar') return 'Chief Land Registrar';
    return role || 'Member';
};

const VALID_NAV_THEMES = new Set(['navy', 'alabaster', 'white']);

export default function Navbar({ overlay = false }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);
    const [navTheme, setNavTheme] = useState('white');
    const [isAtTop, setIsAtTop] = useState(true);
    const headerRef = useRef(null);
    const menuRef = useRef(null);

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

    useEffect(() => {
        if (!menuOpen) return undefined;

        const handleOutsideClick = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setMenuOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [menuOpen]);

    const handleLogout = () => {
        logout();
        setMenuOpen(false);
        setMobileOpen(false);
        navigate('/');
    };

    const dashboard = user ? getDashboardInfo(user.role) : null;
    const initials = user ? getUserInitials(user.name, user.role) : '';
    const roleLabel = user ? getRoleLabel(user.role) : '';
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
            <div className="flex w-full items-center justify-between px-5 py-3.5 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr] lg:px-12">
                <Link
                    to="/"
                    className="flex items-center md:justify-self-start"
                    onClick={() => {
                        setMobileOpen(false);
                        setMenuOpen(false);
                    }}
                >
                    <BrandLogo
                        theme={isNavy ? 'dark' : 'light'}
                        transparentDark={isNavy}
                        size="md"
                    />
                </Link>

                <nav className="hidden items-center gap-8 md:flex md:justify-self-center">
                    <NavLink to="/" end className={navLinkClass}>Home</NavLink>
                    <NavLink to="/about" className={navLinkClass}>About</NavLink>
                    <NavLink to="/help" className={navLinkClass}>Help Center</NavLink>
                    <NavLink to="/contact" className={navLinkClass}>Contact</NavLink>
                </nav>

                <div className="hidden items-center justify-end gap-2.5 md:flex md:justify-self-end">
                    {isAuthenticated && user && dashboard ? (
                        <>
                            <Link
                                to={dashboard.to}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold shadow-sm transition-all ${
                                    isNavy
                                        ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                                        : 'border-[#e7e3da] bg-white/85 text-[#002147] hover:border-[#f0a800] hover:bg-white'
                                }`}
                            >
                                <dashboard.icon size={14} className="text-[#f0a800]" />
                                {dashboard.shortLabel}
                            </Link>

                            <div className="relative" ref={menuRef}>
                                <button
                                    type="button"
                                    onClick={() => setMenuOpen((prev) => !prev)}
                                    aria-expanded={menuOpen}
                                    aria-haspopup="menu"
                                    className={`inline-flex cursor-pointer items-center gap-2 rounded-full border py-1 pr-3 pl-1.5 text-sm font-bold shadow-sm transition-all ${
                                        isNavy
                                            ? 'border-white/20 bg-white/10 text-white hover:bg-white/15'
                                            : 'border-[#e7e3da] bg-white/90 text-[#002147] hover:border-[#002147]/30'
                                    }`}
                                >
                                    <span
                                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black tracking-tight ${
                                            isNavy
                                                ? 'bg-[#f0a800] text-[#002147]'
                                                : 'bg-[#002147] text-[#f0a800]'
                                        }`}
                                    >
                                        {initials}
                                    </span>
                                    <span className="max-w-[130px] truncate">{user.name}</span>
                                    <ChevronDown
                                        size={15}
                                        className={`transition-transform duration-200 ${menuOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {menuOpen && (
                                    <div
                                        role="menu"
                                        className="absolute right-0 mt-2.5 w-64 rounded-2xl border border-[#e7e3da] bg-white p-2 text-left text-[#002147] shadow-xl ring-1 ring-[#002147]/5"
                                    >
                                        <div className="flex items-center gap-3 rounded-xl bg-[#f8f7f5] px-3 py-2.5">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#002147] text-xs font-black text-[#f0a800]">
                                                {initials}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-bold text-[#002147]">
                                                    {user.name}
                                                </p>
                                                {user.email && (
                                                    <p className="truncate text-[11px] text-[#6e6248]">
                                                        {user.email}
                                                    </p>
                                                )}
                                                <span className="mt-1 inline-block rounded bg-[#f0a800]/20 px-2 py-0.5 text-[10px] font-black tracking-wider text-[#002147] uppercase">
                                                    {roleLabel}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="mt-1.5 space-y-0.5">
                                            <Link
                                                to={dashboard.to}
                                                role="menuitem"
                                                onClick={() => setMenuOpen(false)}
                                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-[#002147] transition-colors hover:bg-[#f8f7f5]"
                                            >
                                                <dashboard.icon size={15} className="text-[#f0a800]" />
                                                Open {dashboard.label}
                                            </Link>
                                            <Link
                                                to="/help"
                                                role="menuitem"
                                                onClick={() => setMenuOpen(false)}
                                                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-[#002147] transition-colors hover:bg-[#f8f7f5]"
                                            >
                                                <HelpCircle size={15} className="text-[#6e6248]" />
                                                Help Center
                                            </Link>
                                        </div>

                                        <div className="my-1.5 border-t border-[#e7e3da]" />

                                        <button
                                            type="button"
                                            role="menuitem"
                                            onClick={handleLogout}
                                            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
                                        >
                                            <LogOut size={15} />
                                            Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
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
                                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${
                                        isNavy ? 'bg-white/10' : 'bg-[#f8f7f5]'
                                    }`}
                                >
                                    <span
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                                            isNavy
                                                ? 'bg-[#f0a800] text-[#002147]'
                                                : 'bg-[#002147] text-[#f0a800]'
                                        }`}
                                    >
                                        {initials}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-bold">{user.name}</p>
                                        {user.email && (
                                            <p
                                                className={`truncate text-[11px] ${
                                                    isNavy ? 'text-slate-300' : 'text-[#6e6248]'
                                                }`}
                                            >
                                                {user.email}
                                            </p>
                                        )}
                                    </div>
                                    <span
                                        className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-black uppercase ${
                                            isNavy
                                                ? 'bg-[#f0a800] text-[#002147]'
                                                : 'bg-[#f0a800]/20 text-[#002147]'
                                        }`}
                                    >
                                        {roleLabel}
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
                                    Sign Out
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
