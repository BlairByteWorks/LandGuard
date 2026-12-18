import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import {
    ShieldCheck, User, MapPin, Maximize, Hash,
    AlertTriangle, Zap, CheckCircle, Loader2, ArrowLeft,
    BarChart3, XCircle, Hourglass, Search, Printer, ChevronDown, ChevronUp, Tag, Award, ExternalLink, Bookmark
} from 'lucide-react';
import Layout from '../components/Layout';
import { LandGuardSymbol } from '../components/BrandLogo';
import OfficialDeedModal from '../components/OfficialDeedModal';
import PropertyImageGallery from '../components/PropertyImageGallery';
import KenyaPropertyMap from '../components/KenyaPropertyMap';
import { formatCoords, getCountyByName, estimateKenyaStampDuty, resolveDefaultPropertyImage } from '../utils/kenyaLocations';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import api from '../api/client';

export default function PropertyTrustReportPage() {
    const { titleNumber: paramTitle } = useParams();
    const location = useLocation();
    const activeTitle = decodeURIComponent(paramTitle || location.state?.titleNumber || '');

    return <TrustReportContent key={activeTitle || '__empty__'} activeTitle={activeTitle} />;
}

function TrustReportContent({ activeTitle }) {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showToast } = useToast();

    const dashboardPath = user?.role === 'Seller'
        ? '/seller'
        : user?.role === 'Registrar'
            ? '/registrar'
            : '/buyer';

    const [inlineSearch, setInlineSearch] = useState(activeTitle);
    const [propertyData, setPropertyData] = useState(null);
    const [isLoading, setIsLoading] = useState(Boolean(activeTitle));
    const [error, setError] = useState('');
    const [showMetrics, setShowMetrics] = useState(false);
    const [showAllHistory, setShowAllHistory] = useState(false);
    const [certModalOpen, setCertModalOpen] = useState(false);
    const [isSaved, setIsSaved] = useState(false);
    const [savingShortlist, setSavingShortlist] = useState(false);

    useEffect(() => {
        if (!activeTitle) {
            navigate('/', { replace: true });
            return;
        }

        let active = true;

        api.post('/properties/search', { titleNumber: activeTitle })
            .then(({ data }) => {
                if (active) setPropertyData(data);
            })
            .catch((err) => {
                if (active) {
                    setError(err.response?.data?.message || 'Property not found in the LandGuard registry.');
                }
            })
            .finally(() => {
                if (active) setIsLoading(false);
            });

        return () => {
            active = false;
        };
    }, [activeTitle, navigate]);

    const handleInlineSearch = (e) => {
        e.preventDefault();
        const clean = inlineSearch.trim();
        if (!clean) return;
        navigate(`/report/${encodeURIComponent(clean)}`);
    };

    const overview = propertyData?.overview;
    const valuation = propertyData?.valuation;

    useEffect(() => {
        if (user?.role !== 'Buyer' || !overview?._id) return;
        let active = true;
        api.get('/properties/saved')
            .then(({ data }) => {
                if (active) {
                    const ids = Array.isArray(data?.savedIds) ? data.savedIds.map(String) : [];
                    setIsSaved(ids.includes(String(overview._id)));
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [user?.role, overview?._id]);

    const handleToggleShortlist = async () => {
        if (!overview?._id) return;
        setSavingShortlist(true);
        try {
            const { data } = await api.post(`/properties/saved/${overview._id}`);
            setIsSaved(Boolean(data?.saved));
            showToast(data?.message || 'Updated My Interested Properties.', data?.saved ? 'success' : 'info');
        } catch (err) {
            showToast(err?.response?.data?.message || 'Failed to update shortlist.', 'error');
        } finally {
            setSavingShortlist(false);
        }
    };
    const chain = propertyData?.chainOfCustody || [];
    const trust = propertyData?.trust;

    const dbStatus = overview?.status || 'Pending';
    const reportRef = overview?._id
        ? `LG-${overview._id.slice(-6).toUpperCase()}`
        : 'LG-REPORT';

    const trustScore = trust?.score ?? (dbStatus === 'Verified' ? 95 : dbStatus === 'Pending' ? 45 : 15);
    const trustLabel = trust?.label ?? (dbStatus === 'Verified' ? 'High Integrity' : dbStatus === 'Pending' ? 'Awaiting Verification' : 'High Risk / Rejected');

    const trustTheme = dbStatus === 'Verified' && !valuation?.isHighRisk
        ? { color: 'text-green-800', bg: 'bg-green-50', border: 'border-green-200', badge: 'bg-green-600' }
        : dbStatus === 'Rejected'
            ? { color: 'text-red-800', bg: 'bg-red-50', border: 'border-red-200', badge: 'bg-red-600' }
            : { color: 'text-amber-800', bg: 'bg-amber-50', border: 'border-amber-200', badge: 'bg-amber-500' };

    const visibleHistory = showAllHistory ? chain : chain.slice(0, 4);
    const askingPrice = Number(overview?.listingPrice || 0);
    const estimatedValue = Number(valuation?.estimatedValue || 0);
    const fallbackPropertyImage = overview ? resolveDefaultPropertyImage(overview) : '';
    const galleryImages = overview?.propertyImages?.length
        ? overview.propertyImages
        : (overview?.coverImage
            ? [overview.coverImage]
            : (fallbackPropertyImage ? [fallbackPropertyImage] : []));
    const coords = overview?.coordinates;
    const countyMeta = getCountyByName(overview?.county);
    const stampDutyEstimate = estimateKenyaStampDuty({
        price: askingPrice,
        county: overview?.county,
        landUse: overview?.landUse
    });
    const canViewFullTitle = user?.role === 'Registrar' || (
        overview?.currentOwnerID?._id && String(overview.currentOwnerID._id) === String(user?.id)
    );

    return (
        <Layout>
            {/* Quick Search Header */}
            <div className="no-print bg-[#002147] border-b border-[#001733] px-4 sm:px-6 lg:px-10 py-4">
                <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <Link to={dashboardPath} className="inline-flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-[#f0a800]">
                        <ArrowLeft size={15} /> Back to Dashboard
                    </Link>

                    <form onSubmit={handleInlineSearch} className="flex items-center gap-2 w-full sm:max-w-md">
                        <div className="relative flex-1">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={inlineSearch}
                                onChange={(e) => setInlineSearch(e.target.value)}
                                placeholder="Inspect another Title Number..."
                                className="w-full rounded-lg bg-white/10 border border-white/20 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#f0a800] focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="rounded-lg bg-[#f0a800] px-4 py-2 text-xs font-black text-[#002147] hover:bg-[#d69500] cursor-pointer"
                        >
                            Inspect
                        </button>
                    </form>
                </div>
            </div>

            <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8">
                {isLoading ? (
                    <div className="bg-white rounded-2xl border border-[#e7e3da] p-16 text-center shadow-sm">
                        <Loader2 size={44} className="animate-spin text-[#002147] mx-auto mb-4" />
                        <h2 className="text-xl font-black text-[#002147]">Generating Trust Report...</h2>
                        <p className="text-sm text-[#8d7f5e] mt-1">
                            Verifying Chain of Custody logs and running AI fair market valuation.
                        </p>
                    </div>
                ) : error ? (
                    <div className="bg-white rounded-2xl shadow-sm border border-[#e7e3da] p-12 text-center max-w-2xl mx-auto mt-6">
                        <div className="mx-auto w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-6">
                            <AlertTriangle size={32} />
                        </div>
                        <h2 className="text-2xl font-black text-[#002147] mb-2">Record Not Found</h2>
                        <p className="text-[#8d7f5e] mb-8">{error}</p>
                        <div className="flex flex-wrap gap-3 justify-center">
                            <Link
                                to={dashboardPath}
                                className="inline-flex items-center gap-2 bg-[#f0a800] text-[#002147] px-6 py-3 rounded-xl font-black hover:bg-[#d69500] transition-colors"
                            >
                                <ArrowLeft size={18} /> Back to Dashboard
                            </Link>
                        </div>
                    </div>
                ) : overview ? (
                    <div className="space-y-6">
                        {/* Report Header */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-2xl border border-[#e7e3da] p-6 shadow-sm">
                            <div className="flex items-start gap-4">
                                <LandGuardSymbol variant="default" size={48} className="shrink-0 hidden sm:block" />
                                <div>
                                    <div className="flex flex-wrap items-center gap-3 mb-2">
                                        <h1 className="text-2xl sm:text-3xl font-black text-[#002147]">
                                            Property Trust Report: {overview.titleNumber}
                                        </h1>

                                        {dbStatus === 'Verified' && (
                                            <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 uppercase tracking-wider">
                                                <CheckCircle size={14} /> Verified
                                            </span>
                                        )}
                                        {dbStatus === 'Pending' && (
                                            <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 uppercase tracking-wider">
                                                <Hourglass size={14} /> Pending Verification
                                            </span>
                                        )}
                                        {dbStatus === 'Rejected' && (
                                            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 uppercase tracking-wider">
                                                <XCircle size={14} /> Rejected
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[#8d7f5e] text-sm font-medium">
                                        Generated {new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' })} • Ref: <span className="font-bold text-[#002147]">{reportRef}</span>
                                    </p>
                                </div>
                            </div>

                            <div className="no-print flex flex-wrap items-center gap-2.5 self-start md:self-auto">
                                {user?.role === 'Buyer' && (
                                    <button
                                        type="button"
                                        onClick={handleToggleShortlist}
                                        disabled={savingShortlist}
                                        className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                                            isSaved
                                                ? 'border-[#f0a800] bg-[#fffbeb] text-[#002147]'
                                                : 'border-[#e7e3da] bg-[#f8f7f5] text-[#002147] hover:border-[#f0a800]'
                                        }`}
                                    >
                                        <Bookmark size={16} className={isSaved ? 'fill-[#f0a800] text-[#002147]' : ''} />
                                        {isSaved ? 'Saved in Shortlist' : 'Save to Interested'}
                                    </button>
                                )}
                                {dbStatus === 'Verified' && (
                                    <button
                                        type="button"
                                        onClick={() => setCertModalOpen(true)}
                                        className="inline-flex items-center gap-2 rounded-xl bg-[#f0a800] px-4 py-2.5 text-sm font-black text-[#002147] hover:bg-[#d69500] transition-colors cursor-pointer"
                                    >
                                        <Award size={16} />
                                        {canViewFullTitle ? 'View Official Sealed Deed' : 'View Official Search Certificate'}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="inline-flex items-center gap-2 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-4 py-2.5 text-sm font-bold text-[#002147] hover:border-[#f0a800] transition-colors cursor-pointer"
                                >
                                    <Printer size={16} /> Print / Save PDF
                                </button>
                            </div>
                        </div>

                        {dbStatus === 'Rejected' && overview.rejectionReason && (
                            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
                                <XCircle size={22} className="text-red-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-sm font-black text-red-800">
                                        Registrar Rejection Notice{overview.rejectionCategory ? ` — ${overview.rejectionCategory}` : ''}
                                    </p>
                                    <p className="text-sm text-red-700 mt-1">{overview.rejectionReason}</p>
                                </div>
                            </div>
                        )}

                        {/* Property Visuals & Kenya Map Location */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <PropertyImageGallery
                                images={galleryImages}
                                title={overview.titleNumber}
                            />

                            <div className="bg-white rounded-2xl border border-[#e7e3da] p-4 shadow-sm flex flex-col justify-between gap-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                                    <div>
                                        <h2 className="text-sm font-black text-[#002147]">Official Parcel Location (Kenya)</h2>
                                        <p className="text-xs text-[#8d7f5e]">
                                            {overview.locationWard}, {overview.county || 'Nairobi'} • {formatCoords(coords?.lat, coords?.lng)}
                                        </p>
                                    </div>
                                    {coords?.lat != null && coords?.lng != null && (
                                        <a
                                            href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="no-print inline-flex items-center gap-1 rounded-lg border border-[#e7e3da] bg-[#f8f7f5] px-3 py-1.5 text-xs font-bold text-[#002147] hover:border-[#f0a800]"
                                        >
                                            Google Maps <ExternalLink size={12} />
                                        </a>
                                    )}
                                </div>

                                <KenyaPropertyMap
                                    mode="explore"
                                    properties={[overview]}
                                    singleFocus
                                    heightClass="h-[260px]"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Left Column: Overview + Chain of Custody */}
                            <div className="space-y-6">
                                <div className="bg-white rounded-2xl shadow-sm border border-[#e7e3da] overflow-hidden">
                                    <div className="px-6 py-4 border-b border-[#e7e3da] bg-[#f8f7f5] flex justify-between items-center">
                                        <h2 className="text-base font-black text-[#002147]">Property Overview</h2>
                                        <span className="text-xs font-bold text-[#8d7f5e] uppercase tracking-wider">
                                            {overview.landUse || 'Residential'}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#e7e3da]">
                                        <div className="p-5 flex items-start gap-3.5">
                                            <div className="mt-0.5 text-[#002147] bg-[#f8f7f5] p-2 rounded-lg"><MapPin size={18} /></div>
                                            <div>
                                                <p className="text-[11px] font-bold text-[#8d7f5e] uppercase tracking-wider mb-0.5">Location</p>
                                                <p className="text-[#002147] font-bold text-base">
                                                    {overview.locationWard}{overview.county ? `, ${overview.county}` : ''}
                                                </p>
                                                {countyMeta && (
                                                    <p className="text-[11px] font-semibold text-[#8d7f5e] mt-0.5">
                                                        County Code {countyMeta.code} • {countyMeta.region} Region
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="p-5 flex items-start gap-3.5">
                                            <div className="mt-0.5 text-[#002147] bg-[#f8f7f5] p-2 rounded-lg"><User size={18} /></div>
                                            <div>
                                                <p className="text-[11px] font-bold text-[#8d7f5e] uppercase tracking-wider mb-0.5">Registered Owner</p>
                                                <p className="text-[#002147] font-bold text-base flex items-center gap-1.5">
                                                    {overview.currentOwnerID?.name || 'Verified Owner'}
                                                    {dbStatus === 'Verified' && <CheckCircle size={15} className="text-green-600" />}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-5 flex items-start gap-3.5 border-t border-[#e7e3da]">
                                            <div className="mt-0.5 text-[#002147] bg-[#f8f7f5] p-2 rounded-lg"><Maximize size={18} /></div>
                                            <div>
                                                <p className="text-[11px] font-bold text-[#8d7f5e] uppercase tracking-wider mb-0.5">Parcel Area</p>
                                                <p className="text-[#002147] font-bold text-base">{overview.sizeAcres} Acres</p>
                                            </div>
                                        </div>

                                        <div className="p-5 flex items-start gap-3.5 border-t border-[#e7e3da]">
                                            <div className="mt-0.5 text-[#002147] bg-[#f8f7f5] p-2 rounded-lg"><Hash size={18} /></div>
                                            <div>
                                                <p className="text-[11px] font-bold text-[#8d7f5e] uppercase tracking-wider mb-0.5">Title Number</p>
                                                <p className="text-[#002147] font-bold text-base">{overview.titleNumber}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {overview.additionalNotes && (
                                        <div className="px-6 py-4 border-t border-[#e7e3da] bg-[#f8f7f5]/60">
                                            <p className="text-[11px] font-bold text-[#8d7f5e] uppercase tracking-wider mb-1">Parcel Notes</p>
                                            <p className="text-sm text-slate-700 leading-relaxed">{overview.additionalNotes}</p>
                                        </div>
                                    )}
                                </div>

                                {/* Chain of Custody */}
                                <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#e7e3da]">
                                    <div className="flex justify-between items-center mb-6">
                                        <h2 className="text-base font-black text-[#002147]">Chain of Custody</h2>
                                        {chain.length > 4 && (
                                            <button
                                                type="button"
                                                onClick={() => setShowAllHistory((prev) => !prev)}
                                                className="text-xs font-bold text-[#d69500] uppercase tracking-wider hover:underline cursor-pointer"
                                            >
                                                {showAllHistory ? 'Show Recent' : `Full History (${chain.length})`}
                                            </button>
                                        )}
                                    </div>

                                    <div className="relative border-l-2 border-[#e7e3da] ml-2 space-y-6 pb-2">
                                        <div className="relative pl-6">
                                            <div className={`absolute w-4 h-4 rounded-full -left-[9px] top-1 ring-4 ring-white shadow-sm ${
                                                dbStatus === 'Verified' ? 'bg-green-500' : dbStatus === 'Pending' ? 'bg-[#f0a800]' : 'bg-red-500'
                                            }`} />
                                            <div className={`text-xs font-black uppercase tracking-wider mb-1 ${
                                                dbStatus === 'Verified' ? 'text-green-700' : dbStatus === 'Pending' ? 'text-[#d69500]' : 'text-red-600'
                                            }`}>
                                                Current Status: {dbStatus}
                                            </div>
                                            <p className="font-black text-[#002147] text-sm">
                                                {dbStatus === 'Verified'
                                                    ? 'Registry Validation Confirmed'
                                                    : dbStatus === 'Pending'
                                                        ? 'Awaiting Chief Registrar Inspection'
                                                        : 'Submission Declined by Registrar'}
                                            </p>
                                            {overview.verifiedAt && dbStatus === 'Verified' && (
                                                <p className="text-xs text-[#8d7f5e] mt-1">
                                                    Verified on {new Date(overview.verifiedAt).toLocaleDateString()}
                                                    {overview.verifiedBy?.name ? ` by ${overview.verifiedBy.name}` : ''}
                                                </p>
                                            )}
                                        </div>

                                        {visibleHistory.length > 0 ? (
                                            visibleHistory.map((log) => (
                                                <div key={log._id || `${log.transferDate}-${log.newOwner}`} className="relative pl-6">
                                                    <div className="absolute w-3 h-3 bg-[#002147] rounded-full -left-[7px] top-1.5 ring-4 ring-white" />
                                                    <div className="flex flex-wrap items-center gap-2 mb-1">
                                                        <span className="text-xs font-bold text-[#8d7f5e] uppercase tracking-wider">
                                                            {new Date(log.transferDate).toLocaleDateString('en-KE', {
                                                                year: 'numeric',
                                                                month: 'short',
                                                                day: 'numeric'
                                                            })}
                                                        </span>
                                                        {log.eventType && (
                                                            <span className="rounded bg-[#f8f7f5] border border-[#e7e3da] px-2 py-0.5 text-[10px] font-black uppercase text-[#002147]">
                                                                {log.eventType}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="font-bold text-[#002147] text-sm">
                                                        {log.previousOwner} → {log.newOwner}
                                                    </div>
                                                    {log.notes && (
                                                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{log.notes}</p>
                                                    )}
                                                    <div className="mt-1.5 inline-block bg-[#f8f7f5] border border-[#e7e3da] text-[#8d7f5e] px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                                                        Recorded by: {log.verifiedBy}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-sm text-slate-400 italic pl-6">
                                                No historical custody events recorded yet for this parcel.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Right Column: AI Valuation & Composite Trust Score */}
                            <div className="space-y-6">
                                <div className={`bg-gradient-to-b ${(valuation?.isHighRisk || dbStatus === 'Rejected') ? 'from-red-50' : 'from-[#fffbeb]'} to-white rounded-2xl shadow-sm border-2 ${(valuation?.isHighRisk || dbStatus === 'Rejected') ? 'border-red-200' : 'border-[#f0a800]/40'} overflow-hidden relative`}>
                                    <BarChart3 size={120} className={`absolute -right-6 -top-6 rotate-12 pointer-events-none ${(valuation?.isHighRisk || dbStatus === 'Rejected') ? 'text-red-500/10' : 'text-[#f0a800]/15'}`} />

                                    <div className="p-6 relative z-10">
                                        <div className="flex items-center justify-between gap-2 mb-4">
                                            <div className="flex items-center gap-2">
                                                <div className={`${(valuation?.isHighRisk || dbStatus === 'Rejected') ? 'bg-red-500' : 'bg-[#f0a800]'} p-1.5 rounded text-white`}>
                                                    <Zap size={16} fill="currentColor" />
                                                </div>
                                                <h2 className="text-xs font-black text-[#002147] uppercase tracking-widest">
                                                    AI Fair Market Valuation
                                                </h2>
                                            </div>
                                            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${valuation?.aiServiceOnline ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'}`}>
                                                {valuation?.aiServiceOnline ? 'Live ML Model' : 'Benchmark Estimate'}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                                            <div className="bg-white rounded-xl border border-[#e7e3da] p-4">
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    AI Estimated Value
                                                </p>
                                                <p className="text-2xl sm:text-3xl font-black text-[#002147]">
                                                    Ksh {estimatedValue ? estimatedValue.toLocaleString() : 'N/A'}
                                                </p>
                                                {valuation?.priceRangeLow && valuation?.priceRangeHigh && (
                                                    <p className="text-xs font-semibold text-[#8d7f5e] mt-1">
                                                        Range: {(valuation.priceRangeLow / 1000000).toFixed(1)}M – {(valuation.priceRangeHigh / 1000000).toFixed(1)}M
                                                    </p>
                                                )}
                                            </div>

                                            <div className="bg-white rounded-xl border border-[#e7e3da] p-4">
                                                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1 flex items-center gap-1">
                                                    <Tag size={12} /> Seller Asking Price
                                                </p>
                                                <p className="text-2xl sm:text-3xl font-black text-[#002147]">
                                                    Ksh {askingPrice.toLocaleString()}
                                                </p>
                                                <p className={`text-xs font-bold mt-1 ${
                                                    valuation?.isHighRisk ? 'text-red-600' : 'text-green-700'
                                                }`}>
                                                    {valuation?.variancePercentage ?? 0}% {valuation?.varianceDirection === 'fair' ? 'within fair band' : `${valuation?.varianceDirection || ''} estimate`}
                                                </p>
                                            </div>
                                        </div>

                                        {valuation?.isHighRisk && (
                                            <div className="bg-red-100 text-red-800 p-3.5 rounded-xl flex items-start gap-2.5 mb-5 border border-red-200">
                                                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                                                <p className="text-xs font-bold leading-relaxed">
                                                    Price Anomaly Alert ({valuation.riskLevel} Risk): The seller&apos;s asking price diverges by {valuation.variancePercentage}% from the AI fair market estimate. Conduct an independent physical valuation before paying any deposit.
                                                </p>
                                            </div>
                                        )}

                                        <div className="mb-2 text-sm font-bold text-[#002147] flex justify-between">
                                            <span>Model Confidence Score</span>
                                            <span className={valuation?.isHighRisk ? 'text-red-600' : 'text-[#d69500]'}>
                                                {valuation?.confidence ?? 45}%
                                            </span>
                                        </div>
                                        <div className="w-full bg-slate-200 rounded-full h-2.5 mb-3">
                                            <div
                                                className={`${valuation?.isHighRisk ? 'bg-red-500' : 'bg-[#f0a800]'} h-2.5 rounded-full transition-all`}
                                                style={{ width: `${valuation?.confidence ?? 45}%` }}
                                            />
                                        </div>

                                        <p className="text-xs text-[#8d7f5e] leading-relaxed mb-5">
                                            {valuation?.areaKnown
                                                ? `Matched ward "${valuation.matchedLocation}" using ${valuation.comparablesCount} comparables (${valuation.modelType}).`
                                                : `Area "${overview.locationWard}" has limited local comparables; national median fallback applied.`}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => setShowMetrics((prev) => !prev)}
                                            className="no-print w-full py-3 bg-white border border-[#e7e3da] hover:border-[#f0a800] text-[#002147] font-bold rounded-xl transition-colors text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {showMetrics ? 'Hide Detailed Valuation Metrics' : 'View Detailed Valuation Metrics'}
                                            {showMetrics ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </button>

                                        {showMetrics && (
                                            <div className="mt-4 bg-white rounded-xl border border-[#e7e3da] p-4 grid grid-cols-2 gap-3 text-xs">
                                                <div>
                                                    <p className="text-[#8d7f5e] font-bold uppercase">Asking / Acre</p>
                                                    <p className="text-[#002147] font-black text-sm mt-0.5">
                                                        Ksh {(valuation?.askingPricePerAcre || 0).toLocaleString()}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[#8d7f5e] font-bold uppercase">AI Est. / Acre</p>
                                                    <p className="text-[#002147] font-black text-sm mt-0.5">
                                                        Ksh {(valuation?.predictedPricePerAcre || 0).toLocaleString()}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[#8d7f5e] font-bold uppercase">Ward Median / Acre</p>
                                                    <p className="text-[#002147] font-black text-sm mt-0.5">
                                                        Ksh {(valuation?.areaAvgPricePerAcre || 0).toLocaleString()}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[#8d7f5e] font-bold uppercase">Model Engine</p>
                                                    <p className="text-[#002147] font-black text-sm mt-0.5">
                                                        {valuation?.modelType || 'Ridge Regression'}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Trust Score Card */}
                                <div className={`${trustTheme.bg} border ${trustTheme.border} rounded-2xl p-6 shadow-sm`}>
                                    <div className="flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-4">
                                            <div className={`${trustTheme.badge} text-white p-3 rounded-xl shadow-sm`}>
                                                {dbStatus === 'Verified' ? <ShieldCheck size={28} /> : dbStatus === 'Pending' ? <AlertTriangle size={28} /> : <XCircle size={28} />}
                                            </div>
                                            <div>
                                                <p className={`text-xs font-bold uppercase tracking-wider mb-1 ${trustTheme.color} opacity-80`}>
                                                    Overall Trust Score
                                                </p>
                                                <p className={`${trustTheme.color} font-black text-xl leading-none`}>
                                                    {trustLabel}
                                                </p>
                                            </div>
                                        </div>
                                        <div className={`text-4xl font-black ${trustTheme.color}`}>
                                            {trustScore}<span className="text-lg opacity-60">/100</span>
                                        </div>
                                    </div>

                                    {trust?.breakdown && (
                                        <div className="mt-4 pt-4 border-t border-black/10 grid grid-cols-3 gap-2 text-center text-xs">
                                            <div>
                                                <p className="font-bold opacity-70">Verification</p>
                                                <p className="font-black text-[#002147]">{trust.breakdown.verificationPoints}/60</p>
                                            </div>
                                            <div>
                                                <p className="font-bold opacity-70">Price Fairness</p>
                                                <p className="font-black text-[#002147]">{trust.breakdown.pricingPoints}/25</p>
                                            </div>
                                            <div>
                                                <p className="font-bold opacity-70">Custody Trail</p>
                                                <p className="font-black text-[#002147]">{trust.breakdown.custodyPoints}/15</p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Kenya Statutory Transfer Cost Estimator (Stamp Duty Act Cap 480) */}
                                <div className="bg-white rounded-2xl border border-[#e7e3da] p-6 shadow-sm">
                                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                                        <div>
                                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                Statutory Transfer Guide (Cap 480)
                                            </p>
                                            <h3 className="text-base font-black text-[#002147]">
                                                Estimated Kenya Closing Budget
                                            </h3>
                                        </div>
                                        <span className="rounded-full bg-[#002147]/5 border border-[#002147]/15 px-3 py-1 text-[11px] font-bold text-[#002147]">
                                            {stampDutyEstimate.classification}
                                        </span>
                                    </div>

                                    <div className="space-y-2.5 text-sm">
                                        <div className="flex items-center justify-between text-[#475569]">
                                            <span>Stamp Duty ({stampDutyEstimate.stampDutyRatePct}% of parcel value)</span>
                                            <span className="font-bold text-[#002147]">
                                                Ksh {stampDutyEstimate.stampDuty.toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[#475569]">
                                            <span>Official Search &amp; Registration Fees</span>
                                            <span className="font-bold text-[#002147]">
                                                Ksh {(stampDutyEstimate.officialSearchFee + stampDutyEstimate.registrationFee).toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-[#475569]">
                                            <span>Est. Legal Conveyancing (1.5%, min 35K)</span>
                                            <span className="font-bold text-[#002147]">
                                                Ksh {stampDutyEstimate.estimatedLegalFees.toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="pt-2.5 border-t border-[#e7e3da] flex items-center justify-between">
                                            <span className="text-xs font-black uppercase tracking-wider text-[#8d7f5e]">
                                                Total Statutory + Legal
                                            </span>
                                            <span className="text-base font-black text-[#d69500]">
                                                Ksh {stampDutyEstimate.totalEstimatedClosingCost.toLocaleString()}
                                            </span>
                                        </div>
                                        <div className="rounded-xl bg-[#f8f7f5] border border-[#e7e3da] px-3.5 py-2.5 flex items-center justify-between">
                                            <span className="text-xs font-bold text-[#002147]">Est. Total Buyer Outlay</span>
                                            <span className="text-sm font-black text-[#002147]">
                                                Ksh {stampDutyEstimate.estimatedTotalOutlay.toLocaleString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>

            <OfficialDeedModal
                isOpen={certModalOpen}
                propertyId={overview?._id}
                onClose={() => setCertModalOpen(false)}
            />
        </Layout>
    );
}
