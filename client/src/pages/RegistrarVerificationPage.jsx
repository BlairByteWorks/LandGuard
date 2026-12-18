import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Home, ClipboardList, Hourglass, ClipboardCheck,
    Clock, FileText, Eye, CheckCircle, Loader2, LogOut, XCircle,
    Search, Mail, Send, Menu, X, Award, FilePlus2, MapPin, ImagePlus,
    MessageSquare, ShieldCheck, RefreshCw, ArrowRight, ArrowLeft, AlertTriangle
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import DeedViewerModal from '../components/DeedViewerModal';
import OfficialDeedModal from '../components/OfficialDeedModal';
import OfficialTitleDeed from '../components/OfficialTitleDeed';
import ConfirmModal from '../components/ConfirmModal';
import RejectPropertyModal from '../components/RejectPropertyModal';
import BrandLogo from '../components/BrandLogo';
import KenyaPropertyMap from '../components/KenyaPropertyMap';
import {
    resolveKenyaCoordinates,
    KENYA_COUNTIES,
    KENYA_REGIONS,
    getCountyByName,
    getWardEntriesForCounty,
    getSubCountiesForCounty,
    validateCoordinatesForCounty,
    formatCountyBounds
} from '../utils/kenyaLocations';
import { compressImageFile } from '../utils/imageUtils';

const EMPTY_ISSUE_FORM = {
    titleNumber: '',
    deedPlanNumber: '',
    certificateNumber: '',
    countyCode: '047',
    registrySequence: null,
    county: 'Nairobi',
    locationWard: '',
    tenureType: 'Freehold',
    leaseTermYears: '99',
    landUse: 'Residential',
    sizeAcres: '',
    listingPrice: '',
    ownerId: '',
    ownerName: '',
    ownerIdNumber: '',
    encumbrances: 'NIL — No registered encumbrances',
    additionalNotes: '',
    coordinates: { lat: -1.2921, lng: 36.8219 },
    propertyImages: []
};

export default function RegistrarVerificationPage() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { showToast } = useToast();

    const userName = user?.name || 'Tony B. Okwaro';
    const userEmail = user?.email || 'admin@landguard.com';
    const nameParts = userName.split(/\s+/).filter(Boolean);
    const userInitials = nameParts.length > 1
        ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
        : (nameParts[0]?.[0] || 'T').toUpperCase();

    const [activeTab, setActiveTab] = useState('pending');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const [pendingProperties, setPendingProperties] = useState([]);
    const [verifiedProperties, setVerifiedProperties] = useState([]);
    const [rejectedProperties, setRejectedProperties] = useState([]);
    const [inquiries, setInquiries] = useState([]);
    const [usersDirectory, setUsersDirectory] = useState([]);
    const [stats, setStats] = useState({
        pendingCount: 0,
        verifiedCount: 0,
        rejectedCount: 0,
        reviewedToday: 0,
        avgProcessingHours: 0
    });

    const [issueForm, setIssueForm] = useState(EMPTY_ISSUE_FORM);
    const [issueSubCounty, setIssueSubCounty] = useState('');
    const [issueStep, setIssueStep] = useState(1);
    const [issueStepError, setIssueStepError] = useState('');
    const [sequenceInfo, setSequenceInfo] = useState(null);
    const [loadingSequence, setLoadingSequence] = useState(false);
    const [issueMapFocus, setIssueMapFocus] = useState(null);
    const [isIssuing, setIsIssuing] = useState(false);

    const [isLoading, setIsLoading] = useState(true);
    const [actionLoadingId, setActionLoadingId] = useState(null);

    const [deedViewer, setDeedViewer] = useState({ open: false, propertyId: null, titleNumber: '' });
    const [certModal, setCertModal] = useState({ open: false, propertyId: null });
    const [rejectModal, setRejectModal] = useState({ open: false, mode: 'reject', property: null, loading: false });
    const [transferModal, setTransferModal] = useState({ open: false, property: null, loading: false });

    const [inquiryFilter, setInquiryFilter] = useState('All');
    const [replyingId, setReplyingId] = useState(null);
    const [replyDraft, setReplyDraft] = useState('');
    const [replyStatus, setReplyStatus] = useState('Resolved');
    const [sendingReply, setSendingReply] = useState(false);

    const fetchAllData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [pendingRes, verifiedRes, rejectedRes, statsRes, contactRes, usersRes] = await Promise.all([
                api.get('/properties/pending'),
                api.get('/properties/verified'),
                api.get('/properties/rejected'),
                api.get('/properties/stats'),
                api.get('/contact'),
                api.get('/properties/users/directory')
            ]);

            setPendingProperties(Array.isArray(pendingRes.data) ? pendingRes.data : []);
            setVerifiedProperties(Array.isArray(verifiedRes.data) ? verifiedRes.data : []);
            setRejectedProperties(Array.isArray(rejectedRes.data) ? rejectedRes.data : []);
            if (statsRes.data) setStats(statsRes.data);
            setInquiries(Array.isArray(contactRes.data) ? contactRes.data : []);
            setUsersDirectory(Array.isArray(usersRes.data?.users) ? usersRes.data.users : []);
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to load registrar console.', 'error');
        } finally {
            setIsLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        fetchAllData();
    }, [fetchAllData]);

    const handleVerify = async (propertyId) => {
        setActionLoadingId(propertyId);
        try {
            const { data } = await api.put(`/properties/verify/${propertyId}`);
            showToast(data.message || 'Property verified & sealed!', 'success');
            await fetchAllData();
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to verify property.', 'error');
        } finally {
            setActionLoadingId(null);
        }
    };

    const handleConfirmReject = async ({ category, reason }) => {
        if (!rejectModal.property) return;
        setRejectModal((prev) => ({ ...prev, loading: true }));
        try {
            const endpoint = rejectModal.mode === 'edit'
                ? `/properties/reject/${rejectModal.property._id}/reason`
                : `/properties/reject/${rejectModal.property._id}`;
            await api.put(endpoint, { category, reason });
            showToast(
                rejectModal.mode === 'edit'
                    ? 'Official rejection reason saved.'
                    : 'Property submission rejected with recorded audit reason.',
                'warning'
            );
            setRejectModal({ open: false, mode: 'reject', property: null, loading: false });
            await fetchAllData();
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to save rejection reason.', 'error');
            setRejectModal((prev) => ({ ...prev, loading: false }));
        }
    };

    const handleConfirmTransfer = async (recipientEmail) => {
        if (!transferModal.property) return;
        setTransferModal((prev) => ({ ...prev, loading: true }));
        try {
            const { data } = await api.post(`/properties/transfer/${transferModal.property._id}`, {
                newOwnerEmail: recipientEmail
            });
            showToast(data.message || 'Transfer recorded!', 'success');
            setTransferModal({ open: false, property: null, loading: false });
            await fetchAllData();
        } catch (err) {
            showToast(err.response?.data?.message || 'Transfer failed.', 'error');
            setTransferModal((prev) => ({ ...prev, loading: false }));
        }
    };

    const handleOwnerPick = (selectedId) => {
        const match = usersDirectory.find((u) => u._id === selectedId);
        setIssueForm((prev) => ({
            ...prev,
            ownerId: selectedId,
            ownerName: match ? match.name : prev.ownerName
        }));
    };

    const fetchNextSequence = useCallback(async (countyName) => {
        if (!countyName) return;
        setLoadingSequence(true);
        try {
            const { data } = await api.get(
                `/properties/registrar-next-sequence?county=${encodeURIComponent(countyName)}`
            );
            setSequenceInfo(data);
            setIssueForm((prev) => ({
                ...prev,
                titleNumber: data.titleNumber || prev.titleNumber,
                deedPlanNumber: data.deedPlanNumber || prev.deedPlanNumber,
                certificateNumber: data.certificateNumber || prev.certificateNumber,
                countyCode: data.countyCode || prev.countyCode,
                registrySequence: data.nextSequence ?? prev.registrySequence
            }));
        } catch (err) {
            showToast(
                err.response?.data?.message || 'Unable to compute next county registry sequence.',
                'error'
            );
        } finally {
            setLoadingSequence(false);
        }
    }, [showToast]);

    useEffect(() => {
        if (activeTab !== 'issue' || !issueForm.county) return undefined;
        const timerId = window.setTimeout(() => {
            fetchNextSequence(issueForm.county);
        }, 0);
        return () => window.clearTimeout(timerId);
    }, [activeTab, issueForm.county, fetchNextSequence]);

    const selectedCountyMeta = getCountyByName(issueForm.county);
    const issueSubCounties = getSubCountiesForCounty(issueForm.county);
    const issueWardEntries = getWardEntriesForCounty(issueForm.county);
    const filteredIssueWards = issueSubCounty
        ? issueWardEntries.filter((w) => w.subCounty === issueSubCounty)
        : issueWardEntries;
    const coordValidation = validateCoordinatesForCounty(
        issueForm.coordinates?.lat,
        issueForm.coordinates?.lng,
        issueForm.county
    );

    const handleIssueWardChange = (nextWard) => {
        setIssueStepError('');
        const official = issueWardEntries.find(
            (w) => w.name.toLowerCase() === String(nextWard || '').trim().toLowerCase()
        );
        if (official) {
            setIssueSubCounty(official.subCounty);
            setIssueForm((prev) => ({
                ...prev,
                locationWard: official.name,
                coordinates: { lat: official.lat, lng: official.lng }
            }));
            setIssueMapFocus({ lat: official.lat, lng: official.lng, ts: Date.now() });
            return;
        }

        const resolved = resolveKenyaCoordinates(nextWard, issueForm.county);
        if (resolved.matched && String(resolved.county || '').toLowerCase() === String(issueForm.county || '').toLowerCase()) {
            setIssueForm((prev) => ({
                ...prev,
                locationWard: nextWard,
                coordinates: { lat: resolved.lat, lng: resolved.lng }
            }));
            setIssueMapFocus({ lat: resolved.lat, lng: resolved.lng, ts: Date.now() });
            return;
        }
        setIssueForm((prev) => ({ ...prev, locationWard: nextWard }));
    };

    const handleIssueCountyChange = (nextCounty) => {
        const cInfo = getCountyByName(nextCounty);
        setIssueStepError('');
        setIssueSubCounty('');
        setIssueForm((prev) => ({
            ...prev,
            county: nextCounty,
            countyCode: cInfo?.code || prev.countyCode,
            locationWard: '',
            coordinates: cInfo ? { lat: cInfo.lat, lng: cInfo.lng } : prev.coordinates
        }));
        if (cInfo) {
            setIssueMapFocus({ lat: cInfo.lat, lng: cInfo.lng, ts: Date.now() });
        }
    };

    const handleLatInput = (rawLat) => {
        const num = Number(rawLat);
        setIssueForm((prev) => ({
            ...prev,
            coordinates: {
                lat: rawLat === '' ? '' : (Number.isFinite(num) ? num : prev.coordinates.lat),
                lng: prev.coordinates.lng
            }
        }));
        if (Number.isFinite(num) && Number.isFinite(Number(issueForm.coordinates?.lng))) {
            setIssueMapFocus({ lat: num, lng: Number(issueForm.coordinates.lng), ts: Date.now() });
        }
    };

    const handleLngInput = (rawLng) => {
        const num = Number(rawLng);
        setIssueForm((prev) => ({
            ...prev,
            coordinates: {
                lat: prev.coordinates.lat,
                lng: rawLng === '' ? '' : (Number.isFinite(num) ? num : prev.coordinates.lng)
            }
        }));
        if (Number.isFinite(Number(issueForm.coordinates?.lat)) && Number.isFinite(num)) {
            setIssueMapFocus({ lat: Number(issueForm.coordinates.lat), lng: num, ts: Date.now() });
        }
    };

    const handleGoToStep = (targetStep) => {
        if (targetStep === issueStep) return;
        if (targetStep > 1 && !selectedCountyMeta) {
            const msg = 'Please select a valid Kenyan county first.';
            setIssueStepError(msg);
            showToast(msg, 'warning');
            return;
        }
        if (targetStep > 2) {
            if (!String(issueForm.locationWard || '').trim()) {
                const msg = 'Please select an official Registration Section / Ward first.';
                setIssueStepError(msg);
                showToast(msg, 'warning');
                return;
            }
            if (!coordValidation.valid) {
                setIssueStepError(coordValidation.message);
                showToast(coordValidation.message, 'error');
                return;
            }
        }
        if (targetStep > 3) {
            if (!(Number(issueForm.sizeAcres) > 0) || !(Number(issueForm.listingPrice) > 0)) {
                const msg = 'Please enter valid Parcel Area (Acres) and Assessed Value (Ksh).';
                setIssueStepError(msg);
                showToast(msg, 'warning');
                return;
            }
        }
        setIssueStepError('');
        setIssueStep(targetStep);
    };

    const handleIssuePhotosChange = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;
        try {
            const remaining = 4 - issueForm.propertyImages.length;
            const compressed = await Promise.all(files.slice(0, remaining).map((f) => compressImageFile(f)));
            setIssueForm((prev) => ({
                ...prev,
                propertyImages: [...prev.propertyImages, ...compressed].slice(0, 4)
            }));
        } catch (err) {
            showToast(err.message || 'Could not process image.', 'error');
        } finally {
            e.target.value = '';
        }
    };

    const handleIssueDeedSubmit = async (e) => {
        e.preventDefault();
        setIssueStepError('');
        if (!coordValidation.valid) {
            setIssueStep(2);
            setIssueStepError(coordValidation.message);
            showToast(coordValidation.message, 'error');
            return;
        }
        setIsIssuing(true);
        try {
            const payload = {
                ...issueForm,
                sizeAcres: Number(issueForm.sizeAcres),
                listingPrice: Number(issueForm.listingPrice),
                leaseTermYears: issueForm.tenureType === 'Leasehold' ? Number(issueForm.leaseTermYears) || 99 : null,
                coverImage: issueForm.propertyImages[0] || ''
            };
            const { data } = await api.post('/properties/registrar-issue', payload);
            showToast(data.message || 'Official Title Deed issued and sealed!', 'success');
            setIssueForm(EMPTY_ISSUE_FORM);
            setIssueSubCounty('');
            setIssueStep(1);
            setIssueStepError('');
            setIssueMapFocus(null);
            await fetchAllData();
            setActiveTab('verified');
            if (data.property?._id) {
                setCertModal({ open: true, propertyId: data.property._id });
            }
        } catch (err) {
            const msg = err.response?.data?.message || 'Failed to issue Title Deed.';
            if (err.response?.data?.coordinateError) {
                setIssueStep(2);
            }
            setIssueStepError(msg);
            showToast(msg, 'error');
        } finally {
            setIsIssuing(false);
        }
    };

    const handleInquiryStatusChange = async (id, nextStatus) => {
        try {
            await api.patch(`/contact/${id}`, { status: nextStatus });
            setInquiries((prev) =>
                prev.map((item) => (item._id === id ? { ...item, status: nextStatus } : item))
            );
            showToast(`Inquiry marked as ${nextStatus}.`, 'success');
        } catch (err) {
            showToast(err.response?.data?.message || 'Unable to update inquiry.', 'error');
        }
    };

    const handleSendInquiryReply = async (e, inquiryId) => {
        e.preventDefault();
        const cleanReply = replyDraft.trim();
        if (cleanReply.length < 5) {
            showToast('Please write an official reply of at least 5 characters.', 'warning');
            return;
        }
        setSendingReply(true);
        try {
            const { data } = await api.post(`/contact/${inquiryId}/reply`, {
                reply: cleanReply,
                status: replyStatus
            });
            setInquiries((prev) =>
                prev.map((item) => (item._id === inquiryId ? data.inquiry : item))
            );
            setReplyingId(null);
            setReplyDraft('');
            setReplyStatus('Resolved');
            showToast(data.message || 'Official reply sent to inquirer.', 'success');
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to send official reply.', 'error');
        } finally {
            setSendingReply(false);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const rawList = activeTab === 'pending'
        ? pendingProperties
        : activeTab === 'verified'
            ? verifiedProperties
            : rejectedProperties;

    const q = searchQuery.trim().toLowerCase();
    const currentProperties = !q
        ? rawList
        : rawList.filter((p) =>
            String(p.titleNumber || '').toLowerCase().includes(q) ||
            String(p.locationWard || '').toLowerCase().includes(q) ||
            String(p.certificateNumber || '').toLowerCase().includes(q) ||
            String(p.ownerDisplayName || p.currentOwnerID?.name || '').toLowerCase().includes(q) ||
            String(p.currentOwnerID?.email || '').toLowerCase().includes(q)
        );

    const newInquiriesCount = inquiries.filter((m) => m.status === 'New').length;
    const filteredInquiries = inquiryFilter === 'All'
        ? inquiries
        : inquiries.filter((m) => m.status === inquiryFilter);

    const SidebarContent = (
        <div className="flex flex-col justify-between h-full">
            <div>
                <div className="p-6 flex items-center border-b border-white/10">
                    <Link to="/" className="flex items-center">
                        <BrandLogo theme="dark" size="md" subtitle="Registrar Console" />
                    </Link>
                </div>

                <nav className="flex flex-col gap-1 px-3 mt-5">
                    <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80">
                        Verification &amp; Registry
                    </p>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('pending'); setMobileMenuOpen(false); }}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'pending' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <span className="flex items-center gap-3"><ClipboardList size={18} /> Pending Queue</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-black ${activeTab === 'pending' ? 'bg-[#002147] text-white' : 'bg-white/10 text-white'}`}>
                            {pendingProperties.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('verified'); setMobileMenuOpen(false); }}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'verified' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <span className="flex items-center gap-3"><CheckCircle size={18} /> Verified Registry</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-black ${activeTab === 'verified' ? 'bg-[#002147] text-white' : 'bg-white/10 text-white'}`}>
                            {verifiedProperties.length}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('rejected'); setMobileMenuOpen(false); }}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'rejected' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <span className="flex items-center gap-3"><XCircle size={18} /> Rejected</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-black ${activeTab === 'rejected' ? 'bg-[#002147] text-white' : 'bg-white/10 text-white'}`}>
                            {rejectedProperties.length}
                        </span>
                    </button>

                    <p className="px-3.5 pt-4 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80">
                        Issuance &amp; Desk
                    </p>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('issue'); setMobileMenuOpen(false); }}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'issue' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <span className="flex items-center gap-3"><FilePlus2 size={18} /> Issue Title Deed</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${activeTab === 'issue' ? 'bg-[#002147] text-[#f0a800]' : 'bg-[#f0a800]/20 text-[#f0a800]'}`}>
                            Seal
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveTab('inquiries'); setMobileMenuOpen(false); }}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeTab === 'inquiries' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <span className="flex items-center gap-3"><Mail size={18} /> Support Inbox</span>
                        {newInquiriesCount > 0 && (
                            <span className={`rounded-full px-2 py-0.5 text-xs font-black ${activeTab === 'inquiries' ? 'bg-[#002147] text-white' : 'bg-[#f0a800] text-[#002147]'}`}>
                                {newInquiriesCount}
                            </span>
                        )}
                    </button>

                    <div className="mt-3 pt-3 border-t border-white/10">
                        <Link
                            to="/"
                            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-slate-300 hover:bg-white/10 hover:text-white transition-colors text-sm font-semibold"
                        >
                            <Home size={18} />
                            Public Homepage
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
                            <p className="text-[11px] font-semibold text-[#f0a800] truncate">Chief Land Registrar</p>
                            <p className="text-[10px] text-slate-300 truncate">{userEmail}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center justify-center gap-2 text-white hover:bg-white/10 transition-colors py-2.5 px-4 rounded-xl border border-white/15 text-xs font-bold cursor-pointer"
                    >
                        <LogOut size={15} /> Log Out
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="bg-[#f8f7f5] text-[#181610] flex min-h-screen font-sans">
            <aside className="hidden lg:flex w-68 bg-[#002147] flex-col shrink-0 h-screen sticky top-0 shadow-xl">
                {SidebarContent}
            </aside>

            {mobileMenuOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="w-72 bg-[#002147] h-full shadow-2xl">{SidebarContent}</div>
                    <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
                </div>
            )}

            <main className="flex-1 min-w-0 p-4 sm:p-8 overflow-y-auto">
                <div className="max-w-7xl mx-auto space-y-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen((prev) => !prev)}
                                className="lg:hidden mt-1 p-2 rounded-lg border border-[#e7e3da] bg-white text-[#002147]"
                            >
                                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                            </button>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#8d7f5e]">
                                    Registrar Console <span className="mx-1">/</span>
                                    <span className="text-[#002147]">
                                        {activeTab === 'pending'
                                            ? 'Pending Queue'
                                            : activeTab === 'issue'
                                                ? 'Issue Title Deed'
                                                : activeTab === 'verified'
                                                    ? 'Verified Registry'
                                                    : activeTab === 'rejected'
                                                        ? 'Rejected Submissions'
                                                        : 'Support Inbox'}
                                    </span>
                                </p>
                                <h2 className="text-2xl sm:text-3xl font-black text-[#002147] tracking-tight mt-0.5">
                                    {activeTab === 'pending'
                                        ? 'Pending Title Verifications'
                                        : activeTab === 'issue'
                                            ? 'Register Property & Issue Official Title Deed'
                                            : activeTab === 'verified'
                                                ? 'Verified Land Registry'
                                                : activeTab === 'rejected'
                                                    ? 'Rejected Submissions'
                                                    : 'Support & Verification Inquiries'}
                                </h2>
                                <p className="text-[#8d7f5e] text-sm mt-1">
                                    {activeTab === 'pending'
                                        ? 'Inspect uploaded seller deeds and verify with the Official LandGuard Seal or decline.'
                                        : activeTab === 'issue'
                                            ? 'Enter parcel details on the left—the structured Certificate of Title & Official Seal update live on the right.'
                                            : activeTab === 'verified'
                                                ? 'Official archive of Registrar-verified parcels, sealed certificates, and transfers.'
                                                : activeTab === 'rejected'
                                                    ? 'Declined submissions awaiting seller correction.'
                                                    : 'Messages submitted from the public LandGuard Contact page.'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 self-start md:self-auto">
                            {activeTab !== 'issue' && (
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('issue')}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#f0a800] px-4 py-2.5 text-xs font-black text-[#002147] hover:bg-[#d69500] shadow-sm cursor-pointer"
                                >
                                    <FilePlus2 size={15} /> Issue Title Deed
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Real KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white p-5 rounded-2xl border border-[#e7e3da] shadow-sm">
                            <div className="flex justify-between items-start mb-1">
                                <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider">Pending Queue</p>
                                <Hourglass className="text-[#d69500]" size={20} />
                            </div>
                            <p className="text-3xl font-black text-[#002147]">{stats.pendingCount}</p>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-[#e7e3da] shadow-sm">
                            <div className="flex justify-between items-start mb-1">
                                <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider">Verified Titles</p>
                                <CheckCircle className="text-green-600" size={20} />
                            </div>
                            <p className="text-3xl font-black text-[#002147]">{stats.verifiedCount}</p>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-[#e7e3da] shadow-sm">
                            <div className="flex justify-between items-start mb-1">
                                <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider">Reviewed Today</p>
                                <ClipboardCheck className="text-[#002147]" size={20} />
                            </div>
                            <p className="text-3xl font-black text-[#002147]">{stats.reviewedToday}</p>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-[#e7e3da] shadow-sm">
                            <div className="flex justify-between items-start mb-1">
                                <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider">Avg Turnaround</p>
                                <Clock className="text-[#f0a800]" size={20} />
                            </div>
                            <p className="text-3xl font-black text-[#002147]">{stats.avgProcessingHours} hrs</p>
                        </div>
                    </div>

                    {/* OFFICIAL DEED ISSUANCE STUDIO (4-Step Sequential County Workflow) */}
                    {activeTab === 'issue' ? (
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                            <form
                                onSubmit={handleIssueDeedSubmit}
                                className="xl:col-span-5 bg-white rounded-2xl border border-[#e7e3da] p-6 shadow-sm space-y-5"
                            >
                                <div className="pb-3 border-b border-[#e7e3da] flex items-start justify-between gap-3">
                                    <div>
                                        <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#d69500]">
                                            Step {issueStep} of 4 • Automated County Registry
                                        </span>
                                        <h3 className="text-base font-black text-[#002147] mt-0.5">
                                            Sequential Title Registration
                                        </h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => fetchNextSequence(issueForm.county)}
                                        disabled={loadingSequence}
                                        title="Refresh next sequence number from registry"
                                        className="inline-flex items-center gap-1 rounded-lg border border-[#e7e3da] bg-[#f8f7f5] px-2.5 py-1.5 text-[11px] font-bold text-[#002147] hover:border-[#f0a800] cursor-pointer disabled:opacity-60"
                                    >
                                        <RefreshCw size={12} className={loadingSequence ? 'animate-spin' : ''} />
                                        Sync Sequence
                                    </button>
                                </div>

                                {/* Stepper Navigation Pills */}
                                <div className="grid grid-cols-4 gap-1.5">
                                    {[
                                        { step: 1, label: 'County' },
                                        { step: 2, label: 'Location' },
                                        { step: 3, label: 'Parcel' },
                                        { step: 4, label: 'Seal' }
                                    ].map((s) => {
                                        const isCurrent = issueStep === s.step;
                                        const isCompleted = issueStep > s.step;
                                        return (
                                            <button
                                                key={s.step}
                                                type="button"
                                                onClick={() => handleGoToStep(s.step)}
                                                className={`rounded-xl px-2 py-2 text-center transition-all cursor-pointer border ${
                                                    isCurrent
                                                        ? 'border-[#002147] bg-[#002147] text-white shadow-sm'
                                                        : isCompleted
                                                            ? 'border-green-200 bg-green-50 text-green-800'
                                                            : 'border-[#e7e3da] bg-[#f8f7f5] text-[#6e6248] hover:border-[#f0a800]'
                                                }`}
                                            >
                                                <span className="block text-[10px] font-black uppercase tracking-wider">
                                                    {isCompleted ? `✓ 0${s.step}` : `0${s.step}`}
                                                </span>
                                                <span className="block text-xs font-bold truncate">{s.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {issueStepError && (
                                    <div
                                        role="alert"
                                        className="rounded-xl border border-amber-300 border-l-4 border-l-amber-500 bg-amber-50 px-3.5 py-3 flex items-start gap-2.5 text-xs font-bold text-[#002147] shadow-sm"
                                    >
                                        <AlertTriangle size={16} className="shrink-0 text-amber-600 mt-0.5" />
                                        <span className="flex-1 leading-snug">{issueStepError}</span>
                                        <button
                                            type="button"
                                            onClick={() => setIssueStepError('')}
                                            className="text-amber-700/70 hover:text-amber-900 p-0.5 cursor-pointer"
                                            aria-label="Dismiss warning"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                )}

                                {/* STEP 1: County Jurisdiction & Automated Registry Numbers */}
                                {issueStep === 1 && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1.5">
                                                1. Select County Jurisdiction (All 47 Counties) *
                                            </label>
                                            <select
                                                value={issueForm.county}
                                                onChange={(e) => handleIssueCountyChange(e.target.value)}
                                                className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-3 text-sm font-bold text-[#002147] focus:border-[#f0a800] focus:outline-none cursor-pointer"
                                            >
                                                {KENYA_REGIONS.filter((r) => r.id !== 'All Kenya').map((reg) => (
                                                    <optgroup key={reg.id} label={reg.label}>
                                                        {KENYA_COUNTIES.filter((c) => c.region === reg.id).map((c) => (
                                                            <option key={c.code} value={c.name}>
                                                                {c.code} ({c.abbr}) — {c.name}
                                                            </option>
                                                        ))}
                                                    </optgroup>
                                                ))}
                                            </select>
                                            {selectedCountyMeta && (
                                                <p className="mt-1.5 text-[11px] font-semibold text-[#8d7f5e]">
                                                    {selectedCountyMeta.name} County Land Registry • Code {selectedCountyMeta.code} • {selectedCountyMeta.region} Region
                                                </p>
                                            )}
                                        </div>

                                        <div className="rounded-2xl border border-[#e7e3da] bg-[#f8f7f5] p-4 space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-black uppercase tracking-wider text-[#002147]">
                                                    Automated Sequential Allocation
                                                </span>
                                                {loadingSequence ? (
                                                    <Loader2 size={14} className="animate-spin text-[#002147]" />
                                                ) : (
                                                    <span className="rounded-full bg-[#002147] px-2.5 py-0.5 text-[10px] font-black text-[#f0a800] uppercase">
                                                        Entry #{String(issueForm.registrySequence || 1).padStart(5, '0')}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="rounded-xl bg-white border border-[#e7e3da] px-3.5 py-2.5 text-xs flex items-center justify-between">
                                                <span className="text-[#8d7f5e] font-semibold">Previous Registered Entry</span>
                                                <span className="font-mono font-bold text-[#002147]">
                                                    {sequenceInfo?.lastSequence
                                                        ? `#${String(sequenceInfo.lastSequence).padStart(5, '0')}${sequenceInfo.lastTitleNumber ? ` (${sequenceInfo.lastTitleNumber})` : ''}`
                                                        : 'First Entry in County'}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                <div className="rounded-xl bg-white border border-[#e7e3da] px-3 py-2">
                                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                        Next Title / Parcel No
                                                    </p>
                                                    <p className="font-mono text-sm font-black text-[#002147] mt-0.5">
                                                        {issueForm.titleNumber || 'Calculating...'}
                                                    </p>
                                                </div>
                                                <div className="rounded-xl bg-white border border-[#e7e3da] px-3 py-2">
                                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                        Deed Plan Folio Ref
                                                    </p>
                                                    <p className="font-mono text-sm font-bold text-[#002147] mt-0.5">
                                                        {issueForm.deedPlanNumber || 'Calculating...'}
                                                    </p>
                                                </div>
                                                <div className="sm:col-span-2 rounded-xl bg-white border border-[#e7e3da] px-3 py-2 flex items-center justify-between">
                                                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                        Certificate Serial
                                                    </span>
                                                    <span className="font-mono text-xs font-black text-[#d69500]">
                                                        {issueForm.certificateNumber || 'Calculating...'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleGoToStep(2)}
                                            disabled={loadingSequence || !issueForm.titleNumber}
                                            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#002147] hover:bg-[#003366] text-white font-bold py-3.5 px-5 text-sm shadow-sm cursor-pointer disabled:opacity-60"
                                        >
                                            Continue to Step 2: Standardized Location <ArrowRight size={16} className="text-[#f0a800]" />
                                        </button>
                                    </div>
                                )}

                                {/* STEP 2: Official Constituency & Ward + Standardized WGS84 County Coordinates */}
                                {issueStep === 2 && (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1.5">
                                                    Sub-County / Constituency ({issueSubCounties.length})
                                                </label>
                                                <select
                                                    value={issueSubCounty}
                                                    onChange={(e) => setIssueSubCounty(e.target.value)}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147] focus:border-[#f0a800] focus:outline-none cursor-pointer"
                                                >
                                                    <option value="">All Sub-Counties ({issueWardEntries.length} Wards)</option>
                                                    {issueSubCounties.map((sc) => (
                                                        <option key={sc} value={sc}>
                                                            {sc}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1.5">
                                                    Official Ward in {issueForm.county} *
                                                </label>
                                                <select
                                                    required
                                                    value={issueForm.locationWard}
                                                    onChange={(e) => handleIssueWardChange(e.target.value)}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-bold text-[#002147] focus:border-[#f0a800] focus:outline-none cursor-pointer"
                                                >
                                                    <option value="">
                                                        {issueSubCounty
                                                            ? `Select Ward in ${issueSubCounty} (${filteredIssueWards.length})`
                                                            : `Select Official Ward (${issueWardEntries.length})`}
                                                    </option>
                                                    {issueSubCounty ? (
                                                        filteredIssueWards.map((w) => (
                                                            <option key={`${w.subCounty}-${w.name}`} value={w.name}>
                                                                {w.name}
                                                            </option>
                                                        ))
                                                    ) : (
                                                        issueSubCounties.map((sc) => (
                                                            <optgroup key={sc} label={sc}>
                                                                {issueWardEntries
                                                                    .filter((w) => w.subCounty === sc)
                                                                    .map((w) => (
                                                                        <option key={`${sc}-${w.name}`} value={w.name}>
                                                                            {w.name}
                                                                        </option>
                                                                    ))}
                                                            </optgroup>
                                                        ))
                                                    )}
                                                    {(selectedCountyMeta?.wards || []).some(
                                                        (legacy) => !issueWardEntries.some((w) => w.name.toLowerCase() === legacy.toLowerCase())
                                                    ) && !issueSubCounty && (
                                                        <optgroup label="Curated Estates & Corridors">
                                                            {(selectedCountyMeta?.wards || [])
                                                                .filter((legacy) => !issueWardEntries.some((w) => w.name.toLowerCase() === legacy.toLowerCase()))
                                                                .map((legacy) => (
                                                                    <option key={`legacy-${legacy}`} value={legacy}>
                                                                        {legacy}
                                                                    </option>
                                                                ))}
                                                        </optgroup>
                                                    )}
                                                </select>
                                            </div>
                                        </div>
                                        <p className="text-[11px] font-semibold text-[#6e6248]">
                                            {issueWardEntries.length} IEBC Official Wards across {issueSubCounties.length} Sub-Counties in {issueForm.county}. Picking a ward snaps the GPS pin automatically.
                                        </p>

                                        <div className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                            <span className="font-bold text-[#002147]">
                                                Authorized {issueForm.county} WGS84 Standard
                                            </span>
                                            <span className="font-mono text-[#6e6248]">
                                                {formatCountyBounds(selectedCountyMeta?.bounds)}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    Latitude (° WGS84) *
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.000001"
                                                    required
                                                    value={issueForm.coordinates?.lat ?? ''}
                                                    onChange={(e) => handleLatInput(e.target.value)}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3 py-2 text-sm font-mono font-bold text-[#002147] focus:border-[#f0a800] focus:outline-none"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    Longitude (° WGS84) *
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.000001"
                                                    required
                                                    value={issueForm.coordinates?.lng ?? ''}
                                                    onChange={(e) => handleLngInput(e.target.value)}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3 py-2 text-sm font-mono font-bold text-[#002147] focus:border-[#f0a800] focus:outline-none"
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                    <MapPin size={12} className="text-[#f0a800]" /> Pin Parcel Inside {issueForm.county} Boundary
                                                </label>
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const res = resolveKenyaCoordinates(issueForm.locationWard, issueForm.county);
                                                            const check = validateCoordinatesForCounty(res.lat, res.lng, issueForm.county);
                                                            const snapTarget = check.valid
                                                                ? { lat: res.lat, lng: res.lng }
                                                                : (selectedCountyMeta ? { lat: selectedCountyMeta.lat, lng: selectedCountyMeta.lng } : { lat: res.lat, lng: res.lng });
                                                            setIssueForm((prev) => ({ ...prev, coordinates: snapTarget }));
                                                            setIssueMapFocus({ ...snapTarget, ts: Date.now() });
                                                        }}
                                                        className="text-[11px] font-bold text-[#002147] underline cursor-pointer"
                                                    >
                                                        Snap to Ward / County Center
                                                    </button>
                                                </div>
                                            </div>
                                            <KenyaPropertyMap
                                                mode="picker"
                                                value={issueForm.coordinates}
                                                focusLocation={issueMapFocus}
                                                countyBounds={selectedCountyMeta?.bounds || null}
                                                countyLabel={issueForm.county}
                                                onChange={(nextCoords) => {
                                                    setIssueForm((prev) => ({ ...prev, coordinates: nextCoords }));
                                                }}
                                                heightClass="h-[230px]"
                                            />
                                        </div>

                                        {coordValidation.valid ? (
                                            <div className="rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-green-800">
                                                <CheckCircle size={15} className="shrink-0 text-green-600" />
                                                Coordinates verified inside {issueForm.county} County ({selectedCountyMeta?.code}).
                                            </div>
                                        ) : (
                                            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 flex items-start gap-2 text-xs font-bold text-red-700">
                                                <AlertTriangle size={15} className="shrink-0 mt-0.5 text-red-600" />
                                                <span>{coordValidation.message}</span>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-3 gap-2.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => handleGoToStep(1)}
                                                className="col-span-1 inline-flex items-center justify-center gap-1 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3 py-3 text-xs font-bold text-[#002147] cursor-pointer"
                                            >
                                                <ArrowLeft size={14} /> Back
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleGoToStep(3)}
                                                disabled={!coordValidation.valid || !String(issueForm.locationWard || '').trim()}
                                                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#002147] hover:bg-[#003366] text-white font-bold py-3 px-4 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
                                            >
                                                Continue to Step 3: Parcel Details <ArrowRight size={15} className="text-[#f0a800]" />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* STEP 3: Parcel Particulars & Photos */}
                                {issueStep === 3 && (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    Tenure *
                                                </label>
                                                <select
                                                    value={issueForm.tenureType}
                                                    onChange={(e) => setIssueForm({ ...issueForm, tenureType: e.target.value })}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147] cursor-pointer"
                                                >
                                                    <option value="Freehold">Freehold</option>
                                                    <option value="Leasehold">Leasehold</option>
                                                </select>
                                            </div>

                                            {issueForm.tenureType === 'Leasehold' ? (
                                                <div>
                                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                        Lease Term (Yrs)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={issueForm.leaseTermYears}
                                                        onChange={(e) => setIssueForm({ ...issueForm, leaseTermYears: e.target.value })}
                                                        className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147]"
                                                    />
                                                </div>
                                            ) : (
                                                <div>
                                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                        Land Use *
                                                    </label>
                                                    <select
                                                        value={issueForm.landUse}
                                                        onChange={(e) => setIssueForm({ ...issueForm, landUse: e.target.value })}
                                                        className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147] cursor-pointer"
                                                    >
                                                        <option value="Residential">Residential</option>
                                                        <option value="Commercial">Commercial</option>
                                                        <option value="Agricultural">Agricultural</option>
                                                        <option value="Mixed-Use">Mixed-Use</option>
                                                    </select>
                                                </div>
                                            )}

                                            {issueForm.tenureType === 'Leasehold' && (
                                                <div className="sm:col-span-2">
                                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                        Land Use *
                                                    </label>
                                                    <select
                                                        value={issueForm.landUse}
                                                        onChange={(e) => setIssueForm({ ...issueForm, landUse: e.target.value })}
                                                        className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147] cursor-pointer"
                                                    >
                                                        <option value="Residential">Residential</option>
                                                        <option value="Commercial">Commercial</option>
                                                        <option value="Agricultural">Agricultural</option>
                                                        <option value="Mixed-Use">Mixed-Use</option>
                                                    </select>
                                                </div>
                                            )}

                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    Area (Acres) *
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min="0.01"
                                                    required
                                                    placeholder="0.50"
                                                    value={issueForm.sizeAcres}
                                                    onChange={(e) => {
                                                        setIssueStepError('');
                                                        setIssueForm({ ...issueForm, sizeAcres: e.target.value });
                                                    }}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147]"
                                                />
                                                {Number(issueForm.sizeAcres) > 0 && (
                                                    <p className="mt-1 text-[10px] font-semibold text-[#8d7f5e]">
                                                        {(Number(issueForm.sizeAcres) * 0.404686).toFixed(4)} Hectares
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    Assessed Value (Ksh) *
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    required
                                                    placeholder="25000000"
                                                    value={issueForm.listingPrice}
                                                    onChange={(e) => {
                                                        setIssueStepError('');
                                                        setIssueForm({ ...issueForm, listingPrice: e.target.value });
                                                    }}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147]"
                                                />
                                            </div>
                                        </div>

                                        <div className="pt-2 space-y-2">
                                            <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                <ImagePlus size={12} className="text-[#f0a800]" /> Parcel Photos ({issueForm.propertyImages.length}/4 Optional)
                                            </label>
                                            <div className="flex flex-wrap gap-2">
                                                {issueForm.propertyImages.map((imgSrc, idx) => (
                                                    <div key={`${imgSrc.slice(0, 20)}-${idx}`} className="relative h-14 w-20 rounded-lg overflow-hidden border border-[#e7e3da]">
                                                        <img src={imgSrc} alt={`Parcel ${idx + 1}`} className="w-full h-full object-cover" />
                                                        <button
                                                            type="button"
                                                            onClick={() => setIssueForm((prev) => ({
                                                                ...prev,
                                                                propertyImages: prev.propertyImages.filter((_, i) => i !== idx)
                                                            }))}
                                                            className="absolute top-0.5 right-0.5 rounded-full bg-red-600 p-0.5 text-white cursor-pointer"
                                                        >
                                                            <X size={10} />
                                                        </button>
                                                    </div>
                                                ))}
                                                {issueForm.propertyImages.length < 4 && (
                                                    <label className="h-14 px-3 rounded-lg border-2 border-dashed border-[#e7e3da] bg-[#f8f7f5] hover:border-[#f0a800] flex items-center gap-1.5 text-xs font-bold text-[#002147] cursor-pointer">
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            multiple
                                                            className="hidden"
                                                            onChange={handleIssuePhotosChange}
                                                        />
                                                        <ImagePlus size={14} /> Add Photo
                                                    </label>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => handleGoToStep(2)}
                                                className="col-span-1 inline-flex items-center justify-center gap-1 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3 py-3 text-xs font-bold text-[#002147] cursor-pointer"
                                            >
                                                <ArrowLeft size={14} /> Back
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleGoToStep(4)}
                                                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#002147] hover:bg-[#003366] text-white font-bold py-3 px-4 text-xs sm:text-sm cursor-pointer"
                                            >
                                                Continue to Step 4: Proprietor &amp; Seal <ArrowRight size={15} className="text-[#f0a800]" />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* STEP 4: Registered Proprietor & Official Sealing */}
                                {issueStep === 4 && (
                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                Assign Registered LandGuard Account (Optional)
                                            </label>
                                            <select
                                                value={issueForm.ownerId}
                                                onChange={(e) => handleOwnerPick(e.target.value)}
                                                className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147] cursor-pointer"
                                            >
                                                <option value="">-- Enter Proprietor Manually Below --</option>
                                                {usersDirectory.map((u) => (
                                                    <option key={u._id} value={u._id}>
                                                        {u.name} ({u.email}) — {u.role}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    Proprietor Full Name *
                                                </label>
                                                <input
                                                    required
                                                    placeholder="Wanjiku Mwangi"
                                                    value={issueForm.ownerName}
                                                    onChange={(e) => {
                                                        setIssueStepError('');
                                                        setIssueForm({ ...issueForm, ownerName: e.target.value });
                                                    }}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-bold text-[#002147]"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                    National ID / Reg No
                                                </label>
                                                <input
                                                    placeholder="KE-ID-28491022"
                                                    value={issueForm.ownerIdNumber}
                                                    onChange={(e) => setIssueForm({ ...issueForm, ownerIdNumber: e.target.value })}
                                                    className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147]"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e] mb-1">
                                                Encumbrances / Special Conditions
                                            </label>
                                            <input
                                                value={issueForm.encumbrances}
                                                onChange={(e) => setIssueForm({ ...issueForm, encumbrances: e.target.value })}
                                                className="w-full rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3.5 py-2.5 text-sm font-semibold text-[#002147]"
                                            />
                                        </div>

                                        <div className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-3.5 text-xs space-y-1">
                                            <p className="font-black text-[#002147] uppercase tracking-wider text-[10px]">
                                                Final Registry Confirmation
                                            </p>
                                            <p className="text-[#475569]">
                                                <strong className="text-[#002147]">{issueForm.titleNumber}</strong> • {issueForm.county} ({selectedCountyMeta?.code}) • {issueForm.locationWard}
                                            </p>
                                            <p className="font-mono text-[11px] text-[#6e6248]">
                                                GPS: {Number(issueForm.coordinates.lat).toFixed(4)}°, {Number(issueForm.coordinates.lng).toFixed(4)}° • {issueForm.sizeAcres} Ac
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2.5">
                                            <button
                                                type="button"
                                                onClick={() => handleGoToStep(3)}
                                                className="col-span-1 inline-flex items-center justify-center gap-1 rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3 py-3.5 text-xs font-bold text-[#002147] cursor-pointer"
                                            >
                                                <ArrowLeft size={14} /> Back
                                            </button>
                                            <button
                                                type="submit"
                                                disabled={isIssuing || !coordValidation.valid}
                                                className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-[#002147] hover:bg-[#003366] text-white font-black py-3.5 px-4 shadow-md transition-all disabled:opacity-60 cursor-pointer text-xs sm:text-sm"
                                            >
                                                {isIssuing ? <Loader2 size={18} className="animate-spin" /> : <Award size={18} className="text-[#f0a800]" />}
                                                {isIssuing ? 'Sealing & Registering...' : 'Register Property & Issue Sealed Deed'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </form>

                            <div className="xl:col-span-7 xl:sticky xl:top-6">
                                <OfficialTitleDeed
                                    isPreview
                                    data={{
                                        ...issueForm,
                                        registrarName: userName,
                                        issuedAt: new Date()
                                    }}
                                />
                            </div>
                        </div>
                    ) : activeTab === 'inquiries' ? (
                        <div className="space-y-5">
                            {/* Status Filter Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7e3da] bg-white p-4 shadow-sm">
                                <div className="flex flex-wrap items-center gap-2">
                                    {['All', 'New', 'Reviewed', 'Resolved'].map((tabStatus) => {
                                        const count = tabStatus === 'All'
                                            ? inquiries.length
                                            : inquiries.filter((m) => m.status === tabStatus).length;
                                        const isActive = inquiryFilter === tabStatus;
                                        return (
                                            <button
                                                key={tabStatus}
                                                type="button"
                                                onClick={() => setInquiryFilter(tabStatus)}
                                                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                                                    isActive
                                                        ? 'bg-[#002147] text-white'
                                                        : 'bg-[#f8f7f5] text-[#002147] hover:bg-[#e7e3da]/60'
                                                }`}
                                            >
                                                <span>{tabStatus}</span>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[11px] font-black ${
                                                        isActive
                                                            ? 'bg-[#f0a800] text-[#002147]'
                                                            : 'bg-white text-[#6e6248]'
                                                    }`}
                                                >
                                                    {count}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                <span className="text-xs font-semibold text-[#8d7f5e]">
                                    Showing {filteredInquiries.length} {filteredInquiries.length === 1 ? 'inquiry' : 'inquiries'}
                                </span>
                            </div>

                            {filteredInquiries.length === 0 ? (
                                <div className="rounded-2xl border border-[#e7e3da] bg-white p-12 text-center shadow-sm">
                                    <Mail className="mx-auto mb-3 text-slate-300" size={38} />
                                    <p className="font-black text-base text-[#002147]">No Inquiries in This Queue</p>
                                    <p className="text-xs text-[#8d7f5e] mt-1">
                                        {inquiryFilter === 'All'
                                            ? 'Support inquiries sent from Contact Us or user dashboards will appear here.'
                                            : `No ${inquiryFilter.toLowerCase()} inquiries right now.`}
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredInquiries.map((msg) => {
                                        const thread = Array.isArray(msg.replies) && msg.replies.length > 0
                                            ? msg.replies
                                            : msg.registrarReply
                                                ? [{
                                                    _id: `${msg._id}-legacy`,
                                                    senderName: msg.repliedBy || 'Chief Registrar',
                                                    senderRole: 'Registrar',
                                                    message: msg.registrarReply,
                                                    createdAt: msg.repliedAt || msg.updatedAt
                                                }]
                                                : [];
                                        const isReplyingHere = replyingId === msg._id;

                                        return (
                                            <div
                                                key={msg._id}
                                                className="rounded-2xl border border-[#e7e3da] bg-white p-6 shadow-sm space-y-4"
                                            >
                                                {/* Header Row */}
                                                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e7e3da] pb-4">
                                                    <div className="space-y-1.5">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="rounded-lg bg-[#002147] px-2.5 py-1 font-mono text-xs font-black text-[#f0a800]">
                                                                {msg.ticketRef}
                                                            </span>
                                                            <span className="rounded-full bg-[#f8f7f5] px-2.5 py-0.5 text-[11px] font-bold text-[#002147] border border-[#e7e3da]">
                                                                {msg.senderRole || 'Guest'}
                                                            </span>
                                                            {msg.titleNumber && (
                                                                <Link
                                                                    to={`/report/${encodeURIComponent(msg.titleNumber)}`}
                                                                    className="rounded-md bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-bold text-[#002147] border border-[#f0a800]/50 hover:underline"
                                                                >
                                                                    Parcel: {msg.titleNumber}
                                                                </Link>
                                                            )}
                                                        </div>
                                                        <h3 className="text-base font-black text-[#002147]">{msg.subject}</h3>
                                                        <p className="text-xs text-[#6e6248]">
                                                            From <span className="font-bold text-[#002147]">{msg.name}</span> ({msg.email}) • Received {new Date(msg.createdAt).toLocaleString()}
                                                        </p>
                                                    </div>

                                                    <div className="flex items-center gap-2.5">
                                                        <select
                                                            value={msg.status}
                                                            onChange={(e) => handleInquiryStatusChange(msg._id, e.target.value)}
                                                            aria-label={`Update status for ${msg.ticketRef}`}
                                                            className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] px-3 py-2 text-xs font-bold text-[#002147] cursor-pointer"
                                                        >
                                                            <option value="New">New</option>
                                                            <option value="Reviewed">Reviewed</option>
                                                            <option value="Resolved">Resolved</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                {/* Original Inquiry */}
                                                <div className="rounded-xl border border-[#e7e3da] bg-[#f8f7f5] p-4">
                                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                        Original Inquiry Message
                                                    </p>
                                                    <p className="mt-1.5 text-sm text-[#002147] leading-relaxed whitespace-pre-line">
                                                        {msg.message}
                                                    </p>
                                                </div>

                                                {/* Existing Thread */}
                                                {thread.length > 0 && (
                                                    <div className="space-y-2.5">
                                                        {thread.map((reply) => {
                                                            const isReg = reply.senderRole === 'Registrar';
                                                            return (
                                                                <div
                                                                    key={reply._id}
                                                                    className={`rounded-xl border p-4 ${
                                                                        isReg
                                                                            ? 'border-emerald-200 bg-emerald-50/70'
                                                                            : 'border-[#e7e3da] bg-slate-50'
                                                                    }`}
                                                                >
                                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                                        <span className={`inline-flex items-center gap-1.5 text-xs font-black uppercase ${
                                                                            isReg ? 'text-emerald-800' : 'text-[#002147]'
                                                                        }`}>
                                                                            {isReg
                                                                                ? <><ShieldCheck size={14} className="text-emerald-700" /> Official Registrar Reply ({reply.senderName})</>
                                                                                : <><MessageSquare size={13} className="text-[#8d7f5e]" /> User Follow-Up ({reply.senderName})</>}
                                                                        </span>
                                                                        <span className="text-[11px] font-medium text-[#6e6248]">
                                                                            {new Date(reply.createdAt).toLocaleString()}
                                                                        </span>
                                                                    </div>
                                                                    <p className="mt-1.5 text-sm text-[#002147] leading-relaxed whitespace-pre-line">
                                                                        {reply.message}
                                                                    </p>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                )}

                                                {/* Reply Action & Inline Form */}
                                                {isReplyingHere ? (
                                                    <form
                                                        onSubmit={(e) => handleSendInquiryReply(e, msg._id)}
                                                        className="rounded-xl border border-[#002147]/20 bg-[#f8f7f5] p-4 space-y-3"
                                                    >
                                                        <label className="block text-xs font-bold uppercase tracking-wider text-[#002147]">
                                                            Compose Official Registrar Reply
                                                        </label>
                                                        <textarea
                                                            rows={3}
                                                            required
                                                            value={replyDraft}
                                                            onChange={(e) => setReplyDraft(e.target.value)}
                                                            placeholder="Enter your official registry response, instructions, or status confirmation..."
                                                            className="w-full rounded-xl border border-[#e7e3da] bg-white px-3.5 py-2.5 text-sm text-[#002147] focus:border-[#002147] focus:outline-none"
                                                        />
                                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                                            <div className="flex items-center gap-2 text-xs font-bold text-[#002147]">
                                                                <span>After reply, set status:</span>
                                                                <select
                                                                    value={replyStatus}
                                                                    onChange={(e) => setReplyStatus(e.target.value)}
                                                                    className="rounded-lg border border-[#e7e3da] bg-white px-2.5 py-1.5 text-xs font-bold text-[#002147] cursor-pointer"
                                                                >
                                                                    <option value="Resolved">Mark Resolved</option>
                                                                    <option value="Reviewed">Mark Reviewed</option>
                                                                </select>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setReplyingId(null);
                                                                        setReplyDraft('');
                                                                    }}
                                                                    className="rounded-lg border border-[#e7e3da] bg-white px-3.5 py-2 text-xs font-bold text-[#6e6248] hover:bg-slate-50 cursor-pointer"
                                                                >
                                                                    Cancel
                                                                </button>
                                                                <button
                                                                    type="submit"
                                                                    disabled={sendingReply}
                                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#002147] px-4 py-2 text-xs font-bold text-white hover:bg-[#003366] disabled:opacity-60 cursor-pointer"
                                                                >
                                                                    {sendingReply ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} className="text-[#f0a800]" />}
                                                                    Send Official Reply
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </form>
                                                ) : (
                                                    <div className="flex justify-end pt-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setReplyingId(msg._id);
                                                                setReplyDraft('');
                                                                setReplyStatus('Resolved');
                                                            }}
                                                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#002147] px-4 py-2 text-xs font-bold text-white hover:bg-[#003366] cursor-pointer"
                                                        >
                                                            <Send size={13} className="text-[#f0a800]" />
                                                            {thread.length > 0 ? 'Send Follow-Up Reply' : 'Reply Officially'}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-3 bg-white rounded-2xl border border-[#e7e3da] p-3 shadow-sm max-w-md">
                                <Search size={18} className="text-[#8d7f5e] ml-1" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Filter by title, certificate no, ward, or owner..."
                                    className="w-full text-sm text-[#002147] font-medium outline-none bg-transparent"
                                />
                            </div>

                            <div className="bg-white rounded-2xl border border-[#e7e3da] shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-[#f8f7f5] border-b border-[#e7e3da]">
                                                <th className="px-6 py-4 text-xs font-bold text-[#8d7f5e] uppercase tracking-wider">Property</th>
                                                <th className="px-6 py-4 text-xs font-bold text-[#8d7f5e] uppercase tracking-wider">Size &amp; Value</th>
                                                <th className="px-6 py-4 text-xs font-bold text-[#8d7f5e] uppercase tracking-wider">Owner / Seller</th>
                                                <th className="px-6 py-4 text-xs font-bold text-[#8d7f5e] uppercase tracking-wider">Status &amp; Cert</th>
                                                <th className="px-6 py-4 text-xs font-bold text-[#8d7f5e] uppercase tracking-wider text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#e7e3da]">
                                            {isLoading ? (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-12 text-center text-[#8d7f5e]">
                                                        <Loader2 className="animate-spin mx-auto mb-2 text-[#002147]" size={30} />
                                                        Loading queue...
                                                    </td>
                                                </tr>
                                            ) : currentProperties.length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-12 text-center text-[#8d7f5e]">
                                                        <FileText className="mx-auto mb-3 text-slate-300" size={38} />
                                                        <p className="font-black text-base text-[#002147]">No Properties Found</p>
                                                        <p className="text-xs mt-1">This queue is currently clear.</p>
                                                    </td>
                                                </tr>
                                            ) : (
                                                currentProperties.map((property) => (
                                                    <tr key={property._id} className="hover:bg-[#f8f7f5]/60 transition-colors">
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="flex items-center gap-3">
                                                                {(property.coverImage || property.propertyImages?.[0]) && (
                                                                    <img
                                                                        src={property.coverImage || property.propertyImages[0]}
                                                                        alt={property.titleNumber}
                                                                        className="h-10 w-14 rounded-lg object-cover border border-[#e7e3da] shrink-0"
                                                                    />
                                                                )}
                                                                <div>
                                                                    <div className="text-sm font-black text-[#002147]">{property.titleNumber}</div>
                                                                    <div className="text-xs text-[#8d7f5e]">
                                                                        {property.locationWard}, {property.county || 'Nairobi'} • {property.tenureType || 'Freehold'}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm font-bold text-[#002147]">{property.sizeAcres} Acres</div>
                                                            <div className="text-xs text-[#8d7f5e]">
                                                                Ksh {Number(property.listingPrice || 0).toLocaleString()}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <div className="text-sm font-bold text-[#002147]">
                                                                {property.ownerDisplayName || property.currentOwnerID?.name || 'Unknown Seller'}
                                                            </div>
                                                            <div className="text-xs text-[#8d7f5e]">
                                                                {property.currentOwnerID?.email || 'Registry Record'}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 max-w-[280px]">
                                                            <span className={`px-3 py-1 inline-flex text-xs font-bold rounded-full border ${
                                                                property.status === 'Verified'
                                                                    ? 'bg-green-100 text-green-800 border-green-200'
                                                                    : property.status === 'Rejected'
                                                                        ? 'bg-red-100 text-red-700 border-red-200'
                                                                        : 'bg-amber-100 text-amber-800 border-amber-200'
                                                            }`}>
                                                                {property.status}
                                                            </span>
                                                            {property.certificateNumber && property.status === 'Verified' && (
                                                                <p className="text-[11px] font-mono font-bold text-green-700 mt-1">
                                                                    {property.certificateNumber}
                                                                </p>
                                                            )}
                                                            {property.status === 'Rejected' && (
                                                                property.rejectionReason ? (
                                                                    <div className="mt-1.5 space-y-0.5">
                                                                        {property.rejectionCategory && (
                                                                            <p className="text-[10px] font-black uppercase tracking-wider text-red-800">
                                                                                {property.rejectionCategory}
                                                                            </p>
                                                                        )}
                                                                        <p className="text-xs text-red-600 leading-snug whitespace-normal">
                                                                            {property.rejectionReason}
                                                                        </p>
                                                                    </div>
                                                                ) : (
                                                                    <p className="text-[11px] font-bold text-amber-700 mt-1.5">
                                                                        No official reason recorded
                                                                    </p>
                                                                )
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                            <div className="flex items-center justify-end gap-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setDeedViewer({
                                                                        open: true,
                                                                        propertyId: property._id,
                                                                        titleNumber: property.titleNumber
                                                                    })}
                                                                    disabled={!property.hasDeed}
                                                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e7e3da] bg-[#f8f7f5] text-[#002147] hover:border-[#f0a800] transition-colors text-xs font-bold disabled:opacity-40 cursor-pointer"
                                                                >
                                                                    <Eye size={14} /> Uploaded Deed
                                                                </button>

                                                                {activeTab === 'pending' && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setRejectModal({ open: true, mode: 'reject', property, loading: false })}
                                                                            disabled={actionLoadingId === property._id}
                                                                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold cursor-pointer disabled:opacity-50"
                                                                        >
                                                                            <XCircle size={14} /> Reject
                                                                        </button>

                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleVerify(property._id)}
                                                                            disabled={actionLoadingId === property._id}
                                                                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600 text-white hover:bg-green-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                                                                        >
                                                                            {actionLoadingId === property._id
                                                                                ? <Loader2 size={14} className="animate-spin" />
                                                                                : <CheckCircle size={14} />}
                                                                            Verify &amp; Seal
                                                                        </button>
                                                                    </>
                                                                )}

                                                                {activeTab === 'rejected' && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setRejectModal({ open: true, mode: 'edit', property, loading: false })}
                                                                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f0a800] text-[#002147] hover:bg-[#d69500] text-xs font-black cursor-pointer"
                                                                    >
                                                                        <FileText size={13} />
                                                                        {property.rejectionReason ? 'Edit Reason' : 'Add Reason'}
                                                                    </button>
                                                                )}

                                                                {activeTab === 'verified' && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setCertModal({ open: true, propertyId: property._id })}
                                                                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f0a800] text-[#002147] hover:bg-[#d69500] text-xs font-black cursor-pointer"
                                                                        >
                                                                            <Award size={14} /> Sealed Deed
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setTransferModal({ open: true, property, loading: false })}
                                                                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#002147] text-white hover:bg-[#003366] text-xs font-bold cursor-pointer"
                                                                        >
                                                                            <Send size={13} /> Transfer
                                                                        </button>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </main>

            <DeedViewerModal
                isOpen={deedViewer.open}
                propertyId={deedViewer.propertyId}
                titleNumber={deedViewer.titleNumber}
                onClose={() => setDeedViewer({ open: false, propertyId: null, titleNumber: '' })}
            />

            <OfficialDeedModal
                isOpen={certModal.open}
                propertyId={certModal.propertyId}
                onClose={() => setCertModal({ open: false, propertyId: null })}
            />

            <RejectPropertyModal
                isOpen={rejectModal.open}
                mode={rejectModal.mode}
                property={rejectModal.property}
                initialCategory={rejectModal.property?.rejectionCategory || ''}
                initialReason={rejectModal.property?.rejectionReason || ''}
                isLoading={rejectModal.loading}
                onConfirm={handleConfirmReject}
                onClose={() => setRejectModal({ open: false, mode: 'reject', property: null, loading: false })}
            />

            <ConfirmModal
                isOpen={transferModal.open}
                title={`Record Official Transfer — ${transferModal.property?.titleNumber || ''}`}
                description="Enter the registered LandGuard email address of the new owner. As Registrar, this transfer is immediately verified in the Chain of Custody."
                confirmLabel="Complete Transfer"
                confirmTone="primary"
                requireInput
                inputLabel="New Registered Owner Email"
                inputPlaceholder="buyer@example.com"
                minLength={5}
                isLoading={transferModal.loading}
                onConfirm={handleConfirmTransfer}
                onClose={() => setTransferModal({ open: false, property: null, loading: false })}
            />
        </div>
    );
}
