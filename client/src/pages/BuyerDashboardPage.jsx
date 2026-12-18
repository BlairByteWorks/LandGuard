import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Search, MapPin, Maximize, CheckCircle, Hourglass, XCircle,
    Loader2, Award, ShieldCheck, AlertTriangle, LogOut, Menu, X,
    History, Trash2, BookOpen, LayoutGrid, SearchCheck, ArrowRight, User, Home,
    Map as MapIcon, Columns2, Image as ImageIcon, Mail, Bookmark
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import BrandLogo from '../components/BrandLogo';
import OfficialDeedModal from '../components/OfficialDeedModal';
import KenyaPropertyMap from '../components/KenyaPropertyMap';
import MyInquiriesPanel from '../components/MyInquiriesPanel';
import {
    KENYA_COUNTIES,
    KENYA_REGIONS,
    getWardEntriesForCounty,
    getSubCountiesForCounty,
    resolveDefaultPropertyImage
} from '../utils/kenyaLocations';

export default function BuyerDashboardPage() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { showToast } = useToast();

    const userName = user?.name || 'Buyer';
    const userEmail = user?.email || '';
    const nameParts = userName.split(/\s+/).filter(Boolean);
    const userInitials = nameParts.length > 1
        ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
        : (nameParts[0]?.[0] || 'B').toUpperCase();

    const [activeTab, setActiveTab] = useState('marketplace');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [viewMode, setViewMode] = useState('split');
    const [savedViewMode, setSavedViewMode] = useState('split');
    const [selectedMapId, setSelectedMapId] = useState(null);
    const [selectedSavedMapId, setSelectedSavedMapId] = useState(null);

    // Verified Marketplace state
    const [listings, setListings] = useState([]);
    const [locations, setLocations] = useState([]);
    const [counties, setCounties] = useState(KENYA_COUNTIES);
    const [loadingListings, setLoadingListings] = useState(true);
    const [search, setSearch] = useState('');
    const [countyFilter, setCountyFilter] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [landUseFilter, setLandUseFilter] = useState('');
    const [sort, setSort] = useState('newest');

    // Personal Shortlist ("My Interested Properties") state
    const [savedProperties, setSavedProperties] = useState([]);
    const [savedIds, setSavedIds] = useState([]);
    const [loadingSaved, setLoadingSaved] = useState(true);
    const [savingId, setSavingId] = useState(null);

    // Quick Title Lookup state
    const [lookupTitle, setLookupTitle] = useState('');
    const [lookupLoading, setLookupLoading] = useState(false);
    const [lookupError, setLookupError] = useState('');
    const [lookupResult, setLookupResult] = useState(null);
    const [recentSearches, setRecentSearches] = useState([]);

    // Official Search Certificate Modal
    const [certModal, setCertModal] = useState({ open: false, propertyId: null });

    const fetchSavedProperties = useCallback(async () => {
        setLoadingSaved(true);
        try {
            const { data } = await api.get('/properties/saved');
            setSavedIds(Array.isArray(data?.savedIds) ? data.savedIds : []);
            setSavedProperties(Array.isArray(data?.properties) ? data.properties : []);
        } catch {
            setSavedIds([]);
            setSavedProperties([]);
        } finally {
            setLoadingSaved(false);
        }
    }, []);

    useEffect(() => {
        api.get('/properties/locations')
            .then(({ data }) => {
                if (Array.isArray(data?.locations)) setLocations(data.locations);
                if (Array.isArray(data?.counties) && data.counties.length > 0) setCounties(data.counties);
            })
            .catch(() => {});

        api.get('/auth/history')
            .then(({ data }) => {
                if (Array.isArray(data?.history)) setRecentSearches(data.history);
            })
            .catch(() => {});

        fetchSavedProperties();
    }, [fetchSavedProperties]);

    const fetchMarketplace = useCallback(async () => {
        setLoadingListings(true);
        try {
            const params = new URLSearchParams();
            params.set('status', 'Verified');
            if (search.trim()) params.set('search', search.trim());
            if (countyFilter) params.set('county', countyFilter);
            if (locationFilter) params.set('location', locationFilter);
            if (landUseFilter) params.set('landUse', landUseFilter);
            if (sort) params.set('sort', sort);

            const { data } = await api.get(`/properties/marketplace?${params.toString()}`);
            setListings(Array.isArray(data) ? data : []);
        } catch {
            setListings([]);
        } finally {
            setLoadingListings(false);
        }
    }, [search, countyFilter, locationFilter, landUseFilter, sort]);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchMarketplace();
        }, 180);
        return () => clearTimeout(timer);
    }, [fetchMarketplace]);

    const handleToggleSave = async (propertyId) => {
        if (!propertyId) return;
        setSavingId(propertyId);
        try {
            const { data } = await api.post(`/properties/saved/${propertyId}`);
            setSavedIds(Array.isArray(data?.savedIds) ? data.savedIds : []);
            showToast(
                data?.message || (data?.saved ? 'Added to My Interested Properties.' : 'Removed from shortlist.'),
                data?.saved ? 'success' : 'info'
            );
            await fetchSavedProperties();
        } catch (err) {
            showToast(err?.response?.data?.message || 'Unable to update saved properties.', 'error');
        } finally {
            setSavingId(null);
        }
    };

    const runTitleVerification = async (rawTitle) => {
        const clean = String(rawTitle || '').trim();
        if (!clean) return;
        setLookupTitle(clean);
        setLookupLoading(true);
        setLookupError('');
        setLookupResult(null);

        try {
            const { data } = await api.post('/properties/search', { titleNumber: clean });
            setLookupResult(data);
            const histRes = await api.get('/auth/history').catch(() => null);
            if (histRes?.data?.history) setRecentSearches(histRes.data.history);
        } catch (err) {
            setLookupError(err.response?.data?.message || `No property matching "${clean}" was found.`);
        } finally {
            setLookupLoading(false);
        }
    };

    const handleClearHistory = async () => {
        try {
            await api.delete('/auth/history');
            setRecentSearches([]);
            showToast('Recent search history cleared.', 'info');
        } catch {
            // ignore
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const uniqueWardsCount = useMemo(() => {
        const wards = new Set(listings.map((p) => String(p.locationWard || '').trim().toLowerCase()).filter(Boolean));
        return wards.size;
    }, [listings]);

    const uniqueCountiesCount = useMemo(() => {
        const active = new Set(listings.map((p) => String(p.county || '').trim().toLowerCase()).filter(Boolean));
        return active.size;
    }, [listings]);

    const countyOfficialWards = useMemo(
        () => (countyFilter ? getWardEntriesForCounty(countyFilter) : []),
        [countyFilter]
    );
    const countySubCounties = useMemo(
        () => (countyFilter ? getSubCountiesForCounty(countyFilter) : []),
        [countyFilter]
    );
    const countyActiveApiWards = useMemo(() => {
        if (!countyFilter) return locations;
        const lowerCounty = countyFilter.toLowerCase();
        return locations.filter((loc) => String(loc.county || '').toLowerCase() === lowerCounty);
    }, [countyFilter, locations]);

    const savedIdSet = useMemo(() => new Set(savedIds.map((id) => String(id))), [savedIds]);

    const renderParcelCard = (prop, { isShortlistView = false } = {}) => {
        const isVerified = prop.status === 'Verified';
        const isPending = prop.status === 'Pending';
        const isSaved = savedIdSet.has(String(prop._id));
        const activeMapSelection = isShortlistView ? selectedSavedMapId : selectedMapId;
        const isSelected = activeMapSelection === prop._id;
        const fallbackCover = resolveDefaultPropertyImage(prop);
        const coverSrc = prop.coverImage || prop.propertyImages?.[0] || fallbackCover;
        const photoCount = prop.propertyImages?.length || (coverSrc ? 1 : 0);
        const pricePerAcre = prop.sizeAcres > 0 ? Math.round(prop.listingPrice / prop.sizeAcres) : 0;

        return (
            <div
                key={prop._id}
                className={`bg-white rounded-2xl border-2 overflow-hidden shadow-sm flex flex-col justify-between transition-all hover:shadow-md ${
                    isSelected
                        ? 'border-[#f0a800] ring-2 ring-[#f0a800]/30'
                        : isVerified
                            ? 'border-green-200 hover:border-green-400'
                            : isPending
                                ? 'border-amber-200 hover:border-amber-400'
                                : 'border-red-200'
                }`}
            >
                <div>
                    {/* 16:9 Property Visual Header */}
                    <div className="relative aspect-[16/9] bg-[#002147]/10 overflow-hidden">
                        {coverSrc ? (
                            <img
                                src={coverSrc}
                                alt={`${prop.titleNumber} parcel`}
                                onError={(e) => {
                                    if (e.currentTarget.dataset.fallback) return;
                                    e.currentTarget.dataset.fallback = '1';
                                    e.currentTarget.src = fallbackCover;
                                }}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#002147] to-[#003366] text-white/70">
                                <ImageIcon size={28} className="mb-1 text-[#f0a800]" />
                                <span className="text-[11px] font-bold uppercase tracking-wider">Land Parcel</span>
                            </div>
                        )}

                        <span className={`absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black shadow-md ${
                            isVerified
                                ? 'bg-green-600 text-white'
                                : isPending
                                    ? 'bg-amber-500 text-[#002147]'
                                    : 'bg-red-600 text-white'
                        }`}>
                            {isVerified ? <CheckCircle size={13} /> : isPending ? <Hourglass size={13} /> : <XCircle size={13} />}
                            {isVerified ? 'Verified by Registrar' : isPending ? 'Pending Verification' : 'Rejected'}
                        </span>

                        <button
                            type="button"
                            onClick={() => handleToggleSave(prop._id)}
                            disabled={savingId === prop._id}
                            title={isSaved ? 'Remove from My Interested Properties' : 'Save to My Interested Properties'}
                            className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black shadow-md transition-colors cursor-pointer disabled:opacity-60 ${
                                isSaved
                                    ? 'bg-[#f0a800] text-[#002147] hover:bg-[#d69500]'
                                    : 'bg-white/90 text-[#002147] hover:bg-white'
                            }`}
                        >
                            <Bookmark size={12} className={isSaved ? 'fill-[#002147]' : ''} />
                            {isSaved ? 'Saved' : 'Save'}
                        </button>

                        {photoCount > 0 && (
                            <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/65 backdrop-blur-sm px-2 py-0.5 text-[10px] font-bold text-white">
                                <ImageIcon size={11} /> {photoCount}
                            </span>
                        )}
                    </div>

                    <div className="p-5">
                        <div className="flex items-center justify-between gap-2 mb-2">
                            <h3 className="text-lg font-black text-[#002147]">{prop.titleNumber}</h3>
                            <span className="rounded-md bg-[#f8f7f5] border border-[#e7e3da] px-2 py-0.5 text-[11px] font-bold text-[#002147]">
                                {prop.tenureType || 'Freehold'}
                            </span>
                        </div>

                        <div className="space-y-1.5 text-xs text-[#6e6248] mb-3">
                            <p className="flex items-center gap-2 font-medium">
                                <MapPin size={14} className="text-[#f0a800] shrink-0" />
                                {prop.locationWard}, {prop.county || 'Nairobi'} • {prop.landUse || 'Residential'}
                            </p>
                            <p className="flex items-center gap-2 font-medium">
                                <Maximize size={14} className="text-[#002147] shrink-0" />
                                {prop.sizeAcres} Acres (Ksh {(pricePerAcre / 1000000).toFixed(1)}M/acre)
                            </p>
                            <p className="flex items-center gap-2 font-medium">
                                <User size={14} className="text-[#8d7f5e] shrink-0" />
                                {prop.ownerDisplayName || prop.currentOwnerID?.name || 'Registered Seller'}
                            </p>
                        </div>

                        {prop.status === 'Rejected' && prop.rejectionReason && (
                            <div className="text-xs text-red-700 bg-red-50 border border-red-100 rounded-lg p-2.5 space-y-0.5">
                                {prop.rejectionCategory && (
                                    <p className="text-[10px] font-black uppercase tracking-wider text-red-900">
                                        {prop.rejectionCategory}
                                    </p>
                                )}
                                <p className="font-semibold">
                                    Registrar Note: {prop.rejectionReason}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#e7e3da] space-y-3">
                    <div className="flex items-baseline justify-between">
                        <span className="text-[11px] font-bold uppercase text-[#8d7f5e]">Asking Price</span>
                        <span className="text-base font-black text-[#002147]">
                            Ksh {Number(prop.listingPrice || 0).toLocaleString()}
                        </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Link
                            to={`/report/${encodeURIComponent(prop.titleNumber)}`}
                            className="flex-1 flex items-center justify-center gap-1 rounded-xl bg-[#002147] py-2 px-3 text-xs font-bold text-white hover:bg-[#003366] transition-colors"
                        >
                            Trust Report <ArrowRight size={13} />
                        </Link>

                        {isVerified && (
                            <button
                                type="button"
                                onClick={() => setCertModal({ open: true, propertyId: prop._id })}
                                className="flex items-center justify-center gap-1 rounded-xl bg-[#f0a800] py-2 px-3 text-xs font-black text-[#002147] hover:bg-[#d69500] transition-colors cursor-pointer"
                                title="Open Certificate of Official Search"
                            >
                                <ShieldCheck size={14} /> Official Search
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                if (isShortlistView) {
                                    setSelectedSavedMapId(prop._id);
                                    if (savedViewMode === 'grid') setSavedViewMode('split');
                                } else {
                                    setSelectedMapId(prop._id);
                                    if (viewMode === 'grid') setViewMode('split');
                                }
                            }}
                            className="flex items-center justify-center gap-1 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] py-2 px-2.5 text-xs font-bold text-[#002147] hover:border-[#f0a800] cursor-pointer"
                            title="Locate on Kenya Map"
                        >
                            <MapPin size={13} className="text-[#f0a800]" />
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const SidebarContent = (
        <div className="flex flex-col justify-between h-full">
            <div>
                <div className="p-6 border-b border-white/10">
                    <Link to="/" className="flex items-center">
                        <BrandLogo theme="dark" size="md" subtitle="Buyer Dashboard" />
                    </Link>
                </div>

                <nav className="flex flex-col gap-1 px-3 mt-5">
                    <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80">
                        Discovery &amp; Verification
                    </p>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('marketplace'); setMobileMenuOpen(false); }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'marketplace' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <LayoutGrid size={18} /> Verified Listings
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('saved'); setMobileMenuOpen(false); }}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'saved' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <span className="flex items-center gap-3">
                            <Bookmark size={18} /> My Interested Properties
                        </span>
                        <span
                            className={`rounded-full px-2 py-0.5 text-xs font-black ${
                                activeTab === 'saved' ? 'bg-[#002147] text-white' : 'bg-white/10 text-white'
                            }`}
                        >
                            {savedProperties.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('verify'); setMobileMenuOpen(false); }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'verify' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <SearchCheck size={18} /> Verify Title Number
                    </button>

                    <p className="px-3.5 pt-4 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80">
                        Resources &amp; Support
                    </p>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('guide'); setMobileMenuOpen(false); }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'guide' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <BookOpen size={18} /> Buyer Safety Guide
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('inquiries'); setMobileMenuOpen(false); }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'inquiries' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <Mail size={18} /> Support &amp; Inquiries
                    </button>

                    <div className="mt-3 pt-3 border-t border-white/10">
                        <Link
                            to="/"
                            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                        >
                            <Home size={18} /> Public Homepage
                        </Link>
                    </div>
                </nav>
            </div>

            <div className="p-4 border-t border-white/10">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="h-10 w-10 rounded-full bg-[#f0a800] text-[#002147] flex items-center justify-center font-black text-sm shrink-0">
                            {userInitials}
                        </div>
                        <div className="overflow-hidden">
                            <p className="font-bold text-white text-sm truncate">{userName}</p>
                            <p className="text-[11px] font-semibold text-[#f0a800] truncate">Verified Buyer</p>
                            <p className="text-[10px] text-slate-300 truncate">{userEmail}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 text-xs font-bold text-white hover:bg-white/10 py-2.5 px-4 rounded-xl border border-white/15 transition-colors cursor-pointer"
                    >
                        <LogOut size={15} /> Log Out
                    </button>
                </div>
            </div>
        </div>
    );

    const lookupIsSaved = lookupResult?.overview?._id
        ? savedIdSet.has(String(lookupResult.overview._id))
        : false;

    return (
        <div className="min-h-screen flex bg-[#f8f7f5] font-sans text-[#181610]">
            <aside className="hidden lg:flex w-72 bg-[#002147] flex-col shrink-0 sticky top-0 h-screen shadow-xl">
                {SidebarContent}
            </aside>

            {mobileMenuOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="w-72 bg-[#002147] h-full shadow-2xl">{SidebarContent}</div>
                    <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
                </div>
            )}

            <main className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-white border-b border-[#e7e3da] flex items-center justify-between px-4 sm:px-8 sticky top-0 z-20">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            className="lg:hidden p-2 rounded-lg border border-[#e7e3da] text-[#002147]"
                        >
                            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                        <div className="text-sm font-bold text-[#8d7f5e]">
                            Buyer Workspace <span className="mx-1">/</span>
                            <span className="text-[#002147]">
                                {activeTab === 'marketplace'
                                    ? 'Verified Property Listings'
                                    : activeTab === 'saved'
                                        ? 'My Interested Properties'
                                        : activeTab === 'verify'
                                            ? 'Title Verification Lookup'
                                            : activeTab === 'inquiries'
                                                ? 'Support & Inquiries'
                                                : 'Due-Diligence Guide'}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setActiveTab('verify')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white hover:bg-[#003366] cursor-pointer"
                    >
                        <SearchCheck size={15} className="text-[#f0a800]" /> Verify Title
                    </button>
                </header>

                <div className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
                    {activeTab === 'marketplace' && (
                        <>
                            {/* Clean 3-Card KPI Strip (Verified Only + Shortlist + Wards) */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="bg-white p-5 rounded-2xl border border-green-200 shadow-sm">
                                    <p className="text-green-700 text-xs font-bold uppercase tracking-wider">Registrar Verified Listings</p>
                                    <p className="text-2xl sm:text-3xl font-black text-green-700 mt-1">{listings.length}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('saved')}
                                    className="bg-white p-5 rounded-2xl border border-[#f0a800]/60 shadow-sm text-left hover:border-[#f0a800] transition-colors cursor-pointer"
                                >
                                    <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider flex items-center justify-between">
                                        My Interested Shortlist
                                        <Bookmark size={14} className="text-[#f0a800]" />
                                    </p>
                                    <p className="text-2xl sm:text-3xl font-black text-[#002147] mt-1">{savedProperties.length}</p>
                                </button>
                                <div className="bg-white p-5 rounded-2xl border border-[#e7e3da] shadow-sm">
                                    <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider">Counties Active</p>
                                    <p className="text-2xl sm:text-3xl font-black text-[#002147] mt-1">
                                        {uniqueCountiesCount} <span className="text-base font-bold text-[#8d7f5e]">/ 47</span>
                                    </p>
                                    <p className="text-[11px] font-semibold text-[#8d7f5e] mt-0.5">
                                        Nationwide Registry • {uniqueWardsCount} wards
                                    </p>
                                </div>
                            </div>

                            {/* Search & Filters */}
                            <div className="bg-white rounded-2xl border border-[#e7e3da] p-5 shadow-sm space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
                                    <div className="relative">
                                        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8d7f5e]" />
                                        <input
                                            type="text"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Search Title No, Ward, Owner..."
                                            className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] pl-10 pr-4 py-2.5 text-sm font-medium text-[#002147] focus:border-[#f0a800] focus:outline-none"
                                        />
                                    </div>

                                    <select
                                        value={countyFilter}
                                        onChange={(e) => {
                                            setCountyFilter(e.target.value);
                                            setLocationFilter('');
                                        }}
                                        className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm font-semibold text-[#002147] focus:border-[#f0a800] focus:outline-none cursor-pointer"
                                    >
                                        <option value="">All 47 Counties</option>
                                        {KENYA_REGIONS.filter((r) => r.id !== 'All Kenya').map((reg) => {
                                            const regCounties = counties.filter((c) => c.region === reg.id);
                                            if (regCounties.length === 0) return null;
                                            return (
                                                <optgroup key={reg.id} label={reg.label}>
                                                    {regCounties.map((c) => (
                                                        <option key={c.name} value={c.name}>
                                                            {c.code ? `${c.code} — ${c.name}` : c.name}
                                                            {c.verifiedCount > 0 ? ` (${c.verifiedCount})` : ''}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            );
                                        })}
                                    </select>

                                    <select
                                        value={locationFilter}
                                        onChange={(e) => setLocationFilter(e.target.value)}
                                        className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm font-semibold text-[#002147] focus:border-[#f0a800] focus:outline-none cursor-pointer"
                                    >
                                        <option value="">
                                            {countyFilter
                                                ? `All Wards in ${countyFilter} (${countyOfficialWards.length})`
                                                : 'All Wards / Locations'}
                                        </option>
                                        {!countyFilter ? (
                                            countyActiveApiWards.map((loc) => (
                                                <option key={loc.location} value={loc.location}>{loc.location}</option>
                                            ))
                                        ) : (
                                            <>
                                                {countyActiveApiWards.some(
                                                    (loc) => !countyOfficialWards.some((w) => w.name.toLowerCase() === String(loc.location || '').toLowerCase())
                                                ) && (
                                                    <optgroup label="Featured Estates & Corridors">
                                                        {countyActiveApiWards
                                                            .filter((loc) => !countyOfficialWards.some((w) => w.name.toLowerCase() === String(loc.location || '').toLowerCase()))
                                                            .map((loc) => (
                                                                <option key={`api-${loc.location}`} value={loc.location}>
                                                                    {loc.location}
                                                                </option>
                                                            ))}
                                                    </optgroup>
                                                )}
                                                {countySubCounties.map((sc) => (
                                                    <optgroup key={sc} label={sc}>
                                                        {countyOfficialWards
                                                            .filter((w) => w.subCounty === sc)
                                                            .map((w) => (
                                                                <option key={`${sc}-${w.name}`} value={w.name}>
                                                                    {w.name}
                                                                </option>
                                                            ))}
                                                    </optgroup>
                                                ))}
                                            </>
                                        )}
                                    </select>

                                    <select
                                        value={landUseFilter}
                                        onChange={(e) => setLandUseFilter(e.target.value)}
                                        className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm font-semibold text-[#002147] focus:border-[#f0a800] focus:outline-none cursor-pointer"
                                    >
                                        <option value="">All Land Uses</option>
                                        <option value="Residential">Residential</option>
                                        <option value="Commercial">Commercial</option>
                                        <option value="Agricultural">Agricultural</option>
                                        <option value="Mixed-Use">Mixed-Use</option>
                                    </select>

                                    <select
                                        value={sort}
                                        onChange={(e) => setSort(e.target.value)}
                                        className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm font-semibold text-[#002147] focus:border-[#f0a800] focus:outline-none cursor-pointer"
                                    >
                                        <option value="newest">Sort: Most Recent</option>
                                        <option value="price_asc">Price: Low to High</option>
                                        <option value="price_desc">Price: High to Low</option>
                                        <option value="size_desc">Largest Acreage</option>
                                    </select>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-2 text-xs text-[#6e6248]">
                                        <CheckCircle size={15} className="text-green-600 shrink-0" />
                                        <span>
                                            Showing <strong className="text-[#002147]">Registrar-Verified</strong> listings only. Have a specific Title Number from a seller?{' '}
                                            <button
                                                type="button"
                                                onClick={() => setActiveTab('verify')}
                                                className="font-bold text-[#002147] underline hover:text-[#d69500] cursor-pointer"
                                            >
                                                Check Pending or Rejected status in Verify Title Number →
                                            </button>
                                        </span>
                                    </div>

                                    <div className="inline-flex rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-1">
                                        {[
                                            { id: 'split', label: 'Map + List', icon: Columns2 },
                                            { id: 'grid', label: 'Grid', icon: LayoutGrid },
                                            { id: 'map', label: 'Kenya Map', icon: MapIcon }
                                        ].map((modeOpt) => (
                                            <button
                                                key={modeOpt.id}
                                                type="button"
                                                onClick={() => setViewMode(modeOpt.id)}
                                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                                    viewMode === modeOpt.id
                                                        ? 'bg-[#002147] text-white shadow-sm'
                                                        : 'text-[#002147] hover:bg-white'
                                                }`}
                                            >
                                                <modeOpt.icon size={13} /> {modeOpt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Listings + Interactive Kenya Map */}
                            {loadingListings ? (
                                <div className="bg-white rounded-2xl border border-[#e7e3da] p-16 text-center">
                                    <Loader2 size={36} className="animate-spin mx-auto text-[#002147] mb-3" />
                                    <p className="text-sm font-bold text-[#002147]">Loading verified listings...</p>
                                </div>
                            ) : listings.length === 0 ? (
                                <div className="bg-white rounded-2xl border border-[#e7e3da] p-12 text-center">
                                    <Search size={40} className="mx-auto text-slate-300 mb-3" />
                                    <h3 className="text-xl font-black text-[#002147]">No Matching Verified Listings</h3>
                                    <p className="text-sm text-[#8d7f5e] mt-1 mb-5">
                                        Try clearing a filter or verify an exact Title Number in Verify Title Number.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            setCountyFilter('');
                                            setLocationFilter('');
                                            setLandUseFilter('');
                                        }}
                                        className="rounded-xl bg-[#002147] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                                    >
                                        Reset All Filters
                                    </button>
                                </div>
                            ) : (
                                <div className={viewMode === 'split' ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start' : 'space-y-6'}>
                                    {(viewMode === 'map' || viewMode === 'split') && (
                                        <div className={viewMode === 'split' ? 'xl:col-span-5 xl:sticky xl:top-20 order-first xl:order-last' : ''}>
                                            <KenyaPropertyMap
                                                mode="explore"
                                                properties={listings}
                                                selectedPropertyId={selectedMapId}
                                                onSelectProperty={(prop) => setSelectedMapId(prop._id)}
                                                onOpenReport={(titleNo) => navigate(`/report/${encodeURIComponent(titleNo)}`)}
                                                heightClass={viewMode === 'map' ? 'h-[560px]' : 'h-[480px]'}
                                            />
                                        </div>
                                    )}

                                    {viewMode !== 'map' && (
                                        <div className={viewMode === 'split'
                                            ? 'xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-5'
                                            : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'}
                                        >
                                            {listings.map((prop) => renderParcelCard(prop))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </>
                    )}

                    {activeTab === 'saved' && (
                        <div className="space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e7e3da] bg-white p-6 shadow-sm">
                                <div>
                                    <div className="flex items-center gap-2.5">
                                        <h2 className="text-xl sm:text-2xl font-black text-[#002147]">
                                            My Interested Properties
                                        </h2>
                                        <span className="rounded-full bg-[#f8f7f5] px-2.5 py-0.5 text-xs font-bold text-[#002147] border border-[#e7e3da]">
                                            {savedProperties.length} {savedProperties.length === 1 ? 'Parcel' : 'Parcels'}
                                        </span>
                                    </div>
                                    <p className="text-sm text-[#8d7f5e] mt-1">
                                        Your personal shortlist of properties saved from Verified Listings or Title Verification Lookup for focused due-diligence comparison.
                                    </p>
                                </div>

                                {savedProperties.length > 0 && (
                                    <div className="inline-flex rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-1">
                                        {[
                                            { id: 'split', label: 'Map + List', icon: Columns2 },
                                            { id: 'grid', label: 'Grid', icon: LayoutGrid }
                                        ].map((modeOpt) => (
                                            <button
                                                key={modeOpt.id}
                                                type="button"
                                                onClick={() => setSavedViewMode(modeOpt.id)}
                                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                                                    savedViewMode === modeOpt.id
                                                        ? 'bg-[#002147] text-white shadow-sm'
                                                        : 'text-[#002147] hover:bg-white'
                                                }`}
                                            >
                                                <modeOpt.icon size={13} /> {modeOpt.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {loadingSaved ? (
                                <div className="bg-white rounded-2xl border border-[#e7e3da] p-16 text-center">
                                    <Loader2 size={36} className="animate-spin mx-auto text-[#002147] mb-3" />
                                    <p className="text-sm font-bold text-[#002147]">Loading your saved shortlist...</p>
                                </div>
                            ) : savedProperties.length === 0 ? (
                                <div className="bg-white rounded-2xl border border-[#e7e3da] p-12 text-center shadow-sm">
                                    <Bookmark size={40} className="mx-auto text-[#f0a800] mb-3" />
                                    <h3 className="text-xl font-black text-[#002147]">Your Shortlist Is Empty</h3>
                                    <p className="text-sm text-[#8d7f5e] max-w-md mx-auto mt-1 mb-6">
                                        Save any parcel from Verified Listings or Title Verification Lookup to track its map location, Trust Report, and Official Search Certificate side by side.
                                    </p>
                                    <div className="flex flex-wrap justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setActiveTab('marketplace')}
                                            className="rounded-xl bg-[#f0a800] px-5 py-2.5 text-xs font-black text-[#002147] hover:bg-[#d69500] cursor-pointer"
                                        >
                                            Browse Verified Listings
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setActiveTab('verify')}
                                            className="rounded-xl bg-[#002147] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#003366] cursor-pointer"
                                        >
                                            Verify a Title Number
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className={savedViewMode === 'split' ? 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start' : 'space-y-6'}>
                                    {savedViewMode === 'split' && (
                                        <div className="xl:col-span-5 xl:sticky xl:top-20 order-first xl:order-last">
                                            <KenyaPropertyMap
                                                mode="explore"
                                                properties={savedProperties}
                                                selectedPropertyId={selectedSavedMapId}
                                                onSelectProperty={(prop) => setSelectedSavedMapId(prop._id)}
                                                onOpenReport={(titleNo) => navigate(`/report/${encodeURIComponent(titleNo)}`)}
                                                heightClass="h-[460px]"
                                            />
                                        </div>
                                    )}

                                    <div className={savedViewMode === 'split'
                                        ? 'xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-5'
                                        : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'}
                                    >
                                        {savedProperties.map((prop) => renderParcelCard(prop, { isShortlistView: true }))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'verify' && (
                        <div className="max-w-4xl mx-auto space-y-6">
                            <div className="bg-white rounded-2xl border border-[#e7e3da] p-6 sm:p-8 shadow-sm">
                                <h2 className="text-2xl font-black text-[#002147] mb-2">
                                    Verify Property Title &amp; Registrar Status
                                </h2>
                                <p className="text-sm text-[#8d7f5e] mb-6">
                                    Enter an exact Title Number to inspect its Verified, Pending, or Rejected status, review AI market valuation, and save it to your interested shortlist.
                                </p>

                                <form
                                    onSubmit={(e) => { e.preventDefault(); runTitleVerification(lookupTitle); }}
                                    className="flex flex-col sm:flex-row gap-3"
                                >
                                    <div className="relative flex-1">
                                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8d7f5e]" />
                                        <input
                                            type="text"
                                            required
                                            value={lookupTitle}
                                            onChange={(e) => setLookupTitle(e.target.value)}
                                            placeholder="Enter Title Number (e.g., LR-10421/NBO)"
                                            className="w-full rounded-xl border-2 border-[#e7e3da] bg-[#f8f7f5] pl-11 pr-4 py-3.5 text-sm font-bold text-[#002147] focus:border-[#f0a800] focus:outline-none"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={lookupLoading}
                                        className="rounded-xl bg-[#002147] px-7 py-3.5 text-sm font-black text-white hover:bg-[#003366] disabled:opacity-60 cursor-pointer"
                                    >
                                        {lookupLoading ? 'Checking...' : 'Check Registry'}
                                    </button>
                                </form>

                                {recentSearches.length > 0 && (
                                    <div className="mt-4 flex flex-wrap items-center gap-2">
                                        <span className="flex items-center gap-1 text-xs font-bold text-[#8d7f5e] uppercase tracking-wider">
                                            <History size={13} /> Recent:
                                        </span>
                                        {recentSearches.map((title) => (
                                            <button
                                                key={title}
                                                type="button"
                                                onClick={() => runTitleVerification(title)}
                                                className="rounded-full border border-[#e7e3da] bg-[#f8f7f5] px-3 py-1 text-xs font-bold text-[#002147] hover:border-[#f0a800] cursor-pointer"
                                            >
                                                {title}
                                            </button>
                                        ))}
                                        <button
                                            type="button"
                                            onClick={handleClearHistory}
                                            className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                                            title="Clear history"
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {lookupLoading && (
                                <div className="bg-white rounded-2xl border border-[#e7e3da] p-12 text-center">
                                    <Loader2 size={36} className="animate-spin mx-auto text-[#002147] mb-3" />
                                    <p className="text-sm font-bold text-[#002147]">Checking registry &amp; running AI valuation...</p>
                                </div>
                            )}

                            {lookupError && (
                                <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start gap-3">
                                    <AlertTriangle size={22} className="text-red-600 shrink-0 mt-0.5" />
                                    <div>
                                        <h3 className="font-black text-red-800">Record Not Found</h3>
                                        <p className="text-sm text-red-700 mt-1">{lookupError}</p>
                                    </div>
                                </div>
                            )}

                            {lookupResult?.overview && (
                                <div className="bg-white rounded-2xl border-2 border-[#e7e3da] p-6 sm:p-8 shadow-sm space-y-6">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e7e3da]">
                                        <div>
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-black uppercase mb-2 ${
                                                lookupResult.overview.status === 'Verified'
                                                    ? 'bg-green-100 text-green-800'
                                                    : lookupResult.overview.status === 'Pending'
                                                        ? 'bg-amber-100 text-amber-800'
                                                        : 'bg-red-100 text-red-700'
                                            }`}>
                                                {lookupResult.overview.status === 'Verified'
                                                    ? <><CheckCircle size={14} /> Verified by Chief Registrar</>
                                                    : lookupResult.overview.status === 'Pending'
                                                        ? <><Hourglass size={14} /> Pending Registrar Verification</>
                                                        : <><XCircle size={14} /> Rejected by Registrar</>}
                                            </span>
                                            <h3 className="text-2xl font-black text-[#002147]">
                                                {lookupResult.overview.titleNumber}
                                            </h3>
                                            <p className="text-sm text-[#8d7f5e]">
                                                {lookupResult.overview.locationWard}, {lookupResult.overview.county} • {lookupResult.overview.sizeAcres} Acres ({lookupResult.overview.tenureType || 'Freehold'})
                                            </p>
                                        </div>

                                        <div className="text-left sm:text-right">
                                            <p className="text-xs font-bold uppercase text-[#8d7f5e]">Composite Trust Score</p>
                                            <p className="text-4xl font-black text-[#002147]">
                                                {lookupResult.trust?.score ?? 0}<span className="text-lg opacity-50">/100</span>
                                            </p>
                                        </div>
                                    </div>

                                    {lookupResult.overview.status === 'Rejected' && lookupResult.overview.rejectionReason && (
                                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                            <p className="font-black text-red-900">
                                                Registrar Rejection Warning
                                                {lookupResult.overview.rejectionCategory ? ` — ${lookupResult.overview.rejectionCategory}` : ''}
                                            </p>
                                            <p className="mt-1">{lookupResult.overview.rejectionReason}</p>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                        <div className="rounded-xl bg-[#f8f7f5] border border-[#e7e3da] p-4">
                                            <p className="text-[11px] font-bold uppercase text-[#8d7f5e]">Registered Owner</p>
                                            <p className="text-sm font-black text-[#002147] mt-1">
                                                {lookupResult.overview.ownerDisplayName || lookupResult.overview.currentOwnerID?.name}
                                            </p>
                                        </div>
                                        <div className="rounded-xl bg-[#f8f7f5] border border-[#e7e3da] p-4">
                                            <p className="text-[11px] font-bold uppercase text-[#8d7f5e]">Seller Asking Price</p>
                                            <p className="text-sm font-black text-[#002147] mt-1">
                                                Ksh {Number(lookupResult.overview.listingPrice || 0).toLocaleString()}
                                            </p>
                                        </div>
                                        <div className="rounded-xl bg-[#fffbeb] border border-[#f0a800]/40 p-4">
                                            <p className="text-[11px] font-bold uppercase text-[#8d7f5e]">AI Fair Market Est.</p>
                                            <p className="text-sm font-black text-[#002147] mt-1">
                                                Ksh {Number(lookupResult.valuation?.estimatedValue || 0).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {lookupResult.overview.coverImage && (
                                            <div className="rounded-xl overflow-hidden border border-[#e7e3da] aspect-[16/9]">
                                                <img
                                                    src={lookupResult.overview.coverImage}
                                                    alt={lookupResult.overview.titleNumber}
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        )}
                                        <div className={lookupResult.overview.coverImage ? '' : 'md:col-span-2'}>
                                            <KenyaPropertyMap
                                                mode="explore"
                                                properties={[lookupResult.overview]}
                                                singleFocus
                                                heightClass="h-[220px]"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-3">
                                        <Link
                                            to={`/report/${encodeURIComponent(lookupResult.overview.titleNumber)}`}
                                            className="inline-flex items-center gap-2 rounded-xl bg-[#002147] px-5 py-3 text-sm font-bold text-white hover:bg-[#003366]"
                                        >
                                            Open Full Printable Trust Report <ArrowRight size={16} />
                                        </Link>

                                        {lookupResult.overview.status === 'Verified' && (
                                            <button
                                                type="button"
                                                onClick={() => setCertModal({ open: true, propertyId: lookupResult.overview._id })}
                                                className="inline-flex items-center gap-2 rounded-xl bg-[#f0a800] px-5 py-3 text-sm font-black text-[#002147] hover:bg-[#d69500] cursor-pointer"
                                            >
                                                <Award size={16} /> View Official Search Certificate
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => handleToggleSave(lookupResult.overview._id)}
                                            disabled={savingId === lookupResult.overview._id}
                                            className={`inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                                                lookupIsSaved
                                                    ? 'border-[#f0a800] bg-[#fffbeb] text-[#002147]'
                                                    : 'border-[#e7e3da] bg-[#f8f7f5] text-[#002147] hover:border-[#f0a800]'
                                            }`}
                                        >
                                            <Bookmark size={16} className={lookupIsSaved ? 'fill-[#f0a800] text-[#002147]' : ''} />
                                            {lookupIsSaved ? 'Saved in Shortlist' : 'Save to Interested'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'guide' && (
                        <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-[#e7e3da] p-8 shadow-sm space-y-6">
                            <div className="flex items-center gap-3">
                                <div className="p-3 rounded-xl bg-[#002147] text-[#f0a800]">
                                    <ShieldCheck size={24} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-[#002147]">Buyer Verification Checklist</h2>
                                    <p className="text-sm text-[#8d7f5e]">How to confirm title authenticity before transacting.</p>
                                </div>
                            </div>

                            <div className="grid gap-4">
                                <div className="p-5 rounded-xl bg-[#f8f7f5] border border-[#e7e3da]">
                                    <h3 className="font-black text-[#002147] mb-1">1. Browse Verified Listings &amp; Check Unverified Titles Directly</h3>
                                    <p className="text-sm text-[#6e6248]">
                                        The browse directory displays strictly Registrar-verified listings carrying an Official Digital Seal. If an agent offers a plot outside this list, verify its exact Title Number inside Verify Title Number to see Pending or Rejected warnings.
                                    </p>
                                </div>
                                <div className="p-5 rounded-xl bg-[#f8f7f5] border border-[#e7e3da]">
                                    <h3 className="font-black text-[#002147] mb-1">2. Inspect the Chain of Custody &amp; Encumbrances</h3>
                                    <p className="text-sm text-[#6e6248]">
                                        Open the Trust Report or Official Search Certificate to trace historical allotments, transfers, and whether any encumbrances or caveats are registered against the parcel.
                                    </p>
                                </div>
                                <div className="p-5 rounded-xl bg-[#f8f7f5] border border-[#e7e3da]">
                                    <h3 className="font-black text-[#002147] mb-1">3. Compare Seller Price Against AI Market Valuation</h3>
                                    <p className="text-sm text-[#6e6248]">
                                        If the variance exceeds 20%, LandGuard flags a price anomaly—always investigate abnormally low (&ldquo;distress scam&rdquo;) or inflated quotes.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'inquiries' && (
                        <MyInquiriesPanel />
                    )}
                </div>
            </main>

            <OfficialDeedModal
                isOpen={certModal.open}
                propertyId={certModal.propertyId}
                onClose={() => setCertModal({ open: false, propertyId: null })}
            />
        </div>
    );
}
