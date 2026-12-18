import React from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowRight,
    Award,
    BadgeCheck,
    BarChart3,
    CheckCircle,
    Cpu,
    FileCheck,
    FileText,
    Landmark,
    Lock,
    MapPin,
    SearchCheck,
    ShieldCheck,
    UploadCloud,
} from 'lucide-react';
import Layout from '../components/Layout';
import HomeSplashLoader from '../components/HomeSplashLoader';
import { useAuth } from '../context/useAuth';

const getPortalTarget = (role) => {
    if (role === 'Seller') {
        return {
            path: '/seller',
            label: 'Return to Seller Dashboard',
            shortLabel: 'Seller Portal',
            roleTag: 'Seller Account'
        };
    }
    if (role === 'Registrar') {
        return {
            path: '/registrar',
            label: 'Open Registrar Console',
            shortLabel: 'Registrar Console',
            roleTag: 'Chief Land Registrar'
        };
    }
    return {
        path: '/buyer',
        label: 'Return to Buyer Dashboard',
        shortLabel: 'Buyer Portal',
        roleTag: 'Buyer Account'
    };
};

const STANDARDS = [
    {
        icon: BadgeCheck,
        title: 'Official Sealed A4 Deeds',
        description:
            'Every verified parcel is issued a standardized Certificate of Title with the Chief Registrar seal, SHA-256 fingerprint, and clean single-page A4 PDF print output.',
    },
    {
        icon: MapPin,
        title: 'Interactive Kenya Parcel Map',
        description:
            'Parcels are geospatially pinned across Kenyan counties and wards with green/amber/red status markers and verified property imagery.',
    },
    {
        icon: BarChart3,
        title: 'AI Fair-Market Valuation Index',
        description:
            'Automated county and ward per-acre benchmarks flag distress-scam underpricing or severe overvaluation above 20% variance immediately.',
    },
    {
        icon: ShieldCheck,
        title: 'Chain of Custody & Support Inbox',
        description:
            'Every filing, rejection ground, transfer, and buyer or seller inquiry is chronologically logged and answered inside an auditable workflow.',
    },
];

const WORKFLOW_STEPS = [
    {
        step: '01',
        icon: FileText,
        title: 'Seller Submits Deed',
        description:
            'Sellers enter official parcel particulars, pin location coordinates, and upload Title Deed scans inside the Seller Portal.',
    },
    {
        step: '02',
        icon: Cpu,
        title: 'Registrar Seals & AI Scores',
        description:
            'The Chief Registrar validates or issues an Official Sealed Title Deed while our AI model benchmarks fair market price.',
    },
    {
        step: '03',
        icon: FileCheck,
        title: 'Buyer Verifies & Prints',
        description:
            'Buyers inspect listings inside the Buyer Dashboard, confirm Registrar status, and print Trust Reports & single-page A4 Sealed Deeds.',
    },
];

export default function LandingPage() {
    const { isAuthenticated, user } = useAuth();
    const portal = user ? getPortalTarget(user.role) : null;
    const isBuyer = isAuthenticated && user?.role === 'Buyer';
    const isSeller = isAuthenticated && user?.role === 'Seller';
    const isRegistrar = isAuthenticated && user?.role === 'Registrar';

    return (
        <Layout overlayHeader>
            <HomeSplashLoader />
            {/* BAND 1 — Clean Institutional Hero with original Nairobi backdrop behind transparent header */}
            <section
                data-nav-theme="alabaster"
                className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 pt-24 pb-16 sm:px-6 lg:px-10"
            >
                <div className="absolute inset-0 z-0 bg-[#f8f7f5]">
                    <div className="absolute top-0 right-0 h-[520px] w-[520px] rounded-full bg-[#f0a800]/12 blur-[110px]" />
                    <div className="absolute bottom-0 left-0 h-[420px] w-[420px] rounded-full bg-[#002147]/6 blur-[90px]" />
                    <div
                        className="absolute inset-0 bg-cover bg-center opacity-15"
                        style={{ backgroundImage: "url('/nairobi_background.jpg')" }}
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-white" />
                </div>

                <div className="relative z-10 mx-auto max-w-5xl text-center">
                    {isAuthenticated && user && portal ? (
                        <span className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#e7e3da] bg-white/95 px-4 py-1.5 text-xs font-bold text-[#002147] shadow-sm">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Signed in as {user.name}</span>
                            <span className="text-[#cbd5e1]">•</span>
                            <span className="text-[11px] font-black tracking-wider text-[#b57d00] uppercase">
                                {portal.roleTag}
                            </span>
                        </span>
                    ) : (
                        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e7e3da] bg-white/90 px-4 py-1.5 text-xs font-black tracking-widest text-[#002147] uppercase shadow-sm">
                            <Award size={14} className="text-[#f0a800]" />
                            Kenya Digital Land Verification &amp; Title Registry
                        </span>
                    )}

                    <h1 className="mb-6 text-4xl leading-[1.1] font-black tracking-tight text-[#002147] sm:text-5xl md:text-6xl">
                        Sovereign-Grade Trust for Every{' '}
                        <span className="text-[#d69500]">Kenyan Land</span> Transaction
                    </h1>

                    <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed font-medium text-[#6e6248] sm:text-lg">
                        LandGuard connects property buyers, verified sellers, and the Chief Land Registrar in dedicated role workspaces—complete with immutable Chain of Custody logs, AI fair-market valuations, and officially sealed digital Title Deeds.
                    </p>

                    <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                        {isAuthenticated && portal ? (
                            <>
                                <Link
                                    to={portal.path}
                                    className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#002147] px-8 py-4 text-base font-black text-white shadow-lg transition-all hover:bg-[#003366] sm:w-auto"
                                >
                                    {portal.label} <ArrowRight size={18} className="text-[#f0a800]" />
                                </Link>
                                <Link
                                    to="/help"
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#e7e3da] bg-white px-8 py-4 text-base font-bold text-[#002147] transition-all hover:border-[#f0a800] sm:w-auto"
                                >
                                    Verification Guide
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    state={{ defaultTab: 'register' }}
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#f0a800] px-8 py-4 text-base font-black text-[#002147] shadow-lg transition-all hover:bg-[#d69500] sm:w-auto"
                                >
                                    Create Free Account <ArrowRight size={18} />
                                </Link>
                                <Link
                                    to="/login"
                                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#002147] px-8 py-4 text-base font-bold text-white shadow-md transition-all hover:bg-[#003366] sm:w-auto"
                                >
                                    Sign In to Portal
                                </Link>
                            </>
                        )}
                    </div>

                    <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs font-bold tracking-wider text-[#6e6248] uppercase">
                        <span className="flex items-center gap-1.5"><CheckCircle size={14} className="text-green-600" /> Official Sealed Deeds</span>
                        <span className="flex items-center gap-1.5"><CheckCircle size={14} className="text-[#f0a800]" /> AI Price Anomaly Alerts</span>
                        <span className="flex items-center gap-1.5"><Lock size={14} className="text-[#002147]" /> Strict Role Isolation</span>
                    </div>
                </div>
            </section>

            {/* BAND 2 — Dedicated Dashboards (Pure White, Clean Typographic Cards) */}
            <section
                data-nav-theme="white"
                className="border-b border-[#e7e3da] bg-white px-4 pt-10 pb-20 sm:px-6 lg:px-10"
            >
                <div className="mx-auto max-w-6xl">
                    <div className="mb-14 text-center">
                        <span className="text-xs font-black tracking-widest text-[#d69500] uppercase">
                            Three Purpose-Built Portals
                        </span>
                        <h2 className="mt-2 text-3xl font-black text-[#002147] sm:text-4xl">
                            Dedicated Dashboards for Every Stakeholder
                        </h2>
                        <p className="mx-auto mt-3 max-w-2xl text-[#6e6248]">
                            Every verification lookup, listing upload, and official deed issuance takes place inside a secure, role-specific workspace.
                        </p>
                    </div>

                    <div className="grid gap-8 md:grid-cols-3">
                        {/* Buyer Portal */}
                        <div
                            className={`flex flex-col justify-between rounded-3xl border p-8 transition-all ${
                                isBuyer
                                    ? 'border-[#f0a800] bg-white shadow-md ring-2 ring-[#f0a800]/20'
                                    : 'border-[#e7e3da] bg-[#f8f7f5] hover:border-[#f0a800] hover:shadow-lg'
                            }`}
                        >
                            <div>
                                <div className="mb-6 flex items-start justify-between gap-3">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#002147] text-[#f0a800] shadow-sm">
                                        <SearchCheck size={28} />
                                    </div>
                                    {isBuyer && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0a800]/15 px-3 py-1 text-[10px] font-black tracking-wider text-[#b57d00] uppercase">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            Your Workspace
                                        </span>
                                    )}
                                </div>
                                <h3 className="mb-3 text-xl font-black text-[#002147]">Buyer Dashboard</h3>
                                <p className="mb-5 text-sm leading-relaxed text-[#6e6248]">
                                    Browse all seller listings in one place, search by title number or ward, confirm whether the Registrar has verified each parcel, and inspect AI valuations &amp; sealed certificates.
                                </p>
                            </div>
                            {isBuyer ? (
                                <Link
                                    to="/buyer"
                                    className="inline-flex items-center gap-2 text-sm font-black text-[#002147] hover:text-[#d69500]"
                                >
                                    Open Buyer Portal <ArrowRight size={15} />
                                </Link>
                            ) : isAuthenticated ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                    <Lock size={13} />
                                    Buyer Workspace
                                </span>
                            ) : (
                                <Link
                                    to="/login"
                                    state={{ defaultTab: 'register' }}
                                    className="inline-flex items-center gap-2 text-sm font-black text-[#002147] hover:text-[#d69500]"
                                >
                                    Register as Buyer <ArrowRight size={15} />
                                </Link>
                            )}
                        </div>

                        {/* Seller Portal */}
                        <div
                            className={`flex flex-col justify-between rounded-3xl border p-8 transition-all ${
                                isSeller
                                    ? 'border-[#f0a800] bg-white shadow-md ring-2 ring-[#f0a800]/20'
                                    : 'border-[#e7e3da] bg-[#f8f7f5] hover:border-[#f0a800] hover:shadow-lg'
                            }`}
                        >
                            <div>
                                <div className="mb-6 flex items-start justify-between gap-3">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0a800] text-[#002147] shadow-sm">
                                        <UploadCloud size={28} />
                                    </div>
                                    {isSeller && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0a800]/15 px-3 py-1 text-[10px] font-black tracking-wider text-[#b57d00] uppercase">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            Your Workspace
                                        </span>
                                    )}
                                </div>
                                <h3 className="mb-3 text-xl font-black text-[#002147]">Seller Portal</h3>
                                <p className="mb-5 text-sm leading-relaxed text-[#6e6248]">
                                    Create clean property listings with parcel tenure, deed plan refs, and tamper-hashed Title Deed uploads for Registrar cross-checking and verified ownership transfers.
                                </p>
                            </div>
                            {isSeller ? (
                                <Link
                                    to="/seller"
                                    className="inline-flex items-center gap-2 text-sm font-black text-[#002147] hover:text-[#d69500]"
                                >
                                    Open Seller Portal <ArrowRight size={15} />
                                </Link>
                            ) : isAuthenticated ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#8d7f5e] uppercase">
                                    <Lock size={13} />
                                    Seller Workspace
                                </span>
                            ) : (
                                <Link
                                    to="/login"
                                    state={{ defaultTab: 'register' }}
                                    className="inline-flex items-center gap-2 text-sm font-black text-[#002147] hover:text-[#d69500]"
                                >
                                    Register as Seller <ArrowRight size={15} />
                                </Link>
                            )}
                        </div>

                        {/* Chief Registrar Console */}
                        <div
                            className={`flex flex-col justify-between rounded-3xl border bg-[#002147] p-8 text-white shadow-lg transition-all ${
                                isRegistrar
                                    ? 'border-[#f0a800] ring-2 ring-[#f0a800]'
                                    : 'border-[#002147]/20'
                            }`}
                        >
                            <div>
                                <div className="mb-6 flex items-start justify-between gap-3">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0a800] text-[#002147] shadow-sm">
                                        <Landmark size={28} />
                                    </div>
                                    {isRegistrar && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0a800]/20 px-3 py-1 text-[10px] font-black tracking-wider text-[#f0a800] uppercase">
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                            Your Workspace
                                        </span>
                                    )}
                                </div>
                                <h3 className="mb-3 text-xl font-black text-white">Chief Registrar Console</h3>
                                <p className="mb-5 text-sm leading-relaxed text-slate-300">
                                    Inspect uploaded seller deeds, verify or decline submissions with mandatory audit reasons, and directly register properties by issuing structured, officially sealed Title Deeds.
                                </p>
                            </div>
                            {isRegistrar ? (
                                <Link
                                    to="/registrar"
                                    className="inline-flex items-center gap-2 text-sm font-black text-[#f0a800] hover:underline"
                                >
                                    Open Registrar Console <ArrowRight size={15} />
                                </Link>
                            ) : isAuthenticated ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-300 uppercase">
                                    <Lock size={13} className="text-[#f0a800]" />
                                    Authorized Registrar Only
                                </span>
                            ) : (
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 text-sm font-black text-[#f0a800] hover:underline"
                                >
                                    Authorized Registrar Sign In <ArrowRight size={15} />
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* BAND 3 — Institutional Standards (Deep Navy — scroll-adaptive header shifts cleanly to Navy) */}
            <section
                data-nav-theme="navy"
                className="bg-[#002147] px-4 py-20 text-white sm:px-6 lg:px-10"
            >
                <div className="mx-auto max-w-6xl">
                    <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
                        <div>
                            <span className="text-xs font-black tracking-widest text-[#f0a800] uppercase">
                                Registry Safeguards
                            </span>
                            <h2 className="mt-2 text-3xl font-black text-white sm:text-4xl">
                                Built to Eliminate Kenyan Title Fraud
                            </h2>
                        </div>
                        <p className="max-w-md text-sm text-slate-300">
                            Every safeguard operates automatically across Buyer, Seller, and Registrar workflows without exposing private deed documents publicly.
                        </p>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {STANDARDS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.title}
                                    className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-sm"
                                >
                                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0a800] text-[#002147]">
                                        <Icon size={20} />
                                    </div>
                                    <h3 className="text-base font-black text-white">{item.title}</h3>
                                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                                        {item.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* BAND 4 — How LandGuard Works (Warm Alabaster) */}
            <section
                data-nav-theme="alabaster"
                className="bg-[#f8f7f5] px-4 py-20 sm:px-6 lg:px-10"
            >
                <div className="mx-auto max-w-6xl">
                    <div className="mb-14 text-center">
                        <h2 className="text-3xl font-black text-[#002147] md:text-4xl">How LandGuard Works</h2>
                        <p className="mt-3 text-lg font-medium text-[#6e6248]">
                            Three transparent steps from deed filing to verified ownership.
                        </p>
                    </div>

                    <div className="relative grid gap-10 md:grid-cols-3">
                        <div className="hidden md:block absolute top-12 right-[15%] left-[15%] z-0 h-0.5 bg-[#e7e3da]" />

                        {WORKFLOW_STEPS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.step}
                                    className="relative z-10 flex flex-col items-center rounded-3xl border border-[#e7e3da] bg-white p-9 text-center shadow-sm"
                                >
                                    <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#f0a800] bg-white shadow-sm">
                                        <Icon size={30} className="text-[#002147]" />
                                    </div>
                                    <h3 className="mb-2 text-lg font-black text-[#002147]">
                                        {Number(item.step)}. {item.title}
                                    </h3>
                                    <p className="text-sm leading-relaxed text-[#6e6248]">
                                        {item.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* BAND 5 — Closing CTA (Deep Navy flowing cleanly into Footer) */}
            <section
                data-nav-theme="navy"
                className="bg-[#002147] px-4 py-14 text-white sm:px-6 lg:px-10"
            >
                <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                        <h2 className="text-2xl font-black text-white sm:text-3xl">
                            {isAuthenticated && portal
                                ? `Continue in your ${portal.shortLabel}`
                                : 'Ready to verify or register a Kenyan land parcel?'}
                        </h2>
                        <p className="mt-1.5 text-sm text-slate-300 sm:text-base">
                            {isAuthenticated && portal
                                ? 'Jump straight back into your verified LandGuard workspace or reach our Kenya National Registry Desk (All 47 Counties).'
                                : 'Sign into your role workspace or contact the LandGuard Kenya National Registry Desk (All 47 Counties).'}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            to={isAuthenticated && portal ? portal.path : '/login'}
                            state={!isAuthenticated ? { defaultTab: 'register' } : undefined}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#f0a800] px-6 py-3 text-sm font-black text-[#002147] shadow-md transition-colors hover:bg-[#d69500]"
                        >
                            {isAuthenticated && portal ? portal.label : 'Get Started Free'}
                            <ArrowRight size={16} />
                        </Link>
                        <Link
                            to="/contact"
                            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-white/20"
                        >
                            Contact Support
                        </Link>
                    </div>
                </div>
            </section>
        </Layout>
    );
}
