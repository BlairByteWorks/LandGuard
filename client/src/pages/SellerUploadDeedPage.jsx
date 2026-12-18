import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, Home, PlusCircle, FileText,
    UploadCloud, CheckCircle, LogOut, Loader2, AlertTriangle, FileUp,
    Eye, Edit3, Trash2, Send, Menu, X, Award, ImagePlus, MapPin, Mail, Store, EyeOff
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/useAuth';
import { useToast } from '../context/useToast';
import DeedViewerModal from '../components/DeedViewerModal';
import OfficialDeedModal from '../components/OfficialDeedModal';
import ConfirmModal from '../components/ConfirmModal';
import BrandLogo from '../components/BrandLogo';
import KenyaPropertyMap from '../components/KenyaPropertyMap';
import MyInquiriesPanel from '../components/MyInquiriesPanel';
import {
    resolveKenyaCoordinates,
    KENYA_COUNTIES,
    KENYA_REGIONS,
    getCountyByName,
    getWardEntriesForCounty,
    getSubCountiesForCounty
} from '../utils/kenyaLocations';
import { compressImageFile } from '../utils/imageUtils';

export default function SellerUploadDeedPage() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { showToast } = useToast();

    const userName = user?.name || 'Seller';
    const userEmail = user?.email || '';
    const nameParts = userName.split(/\s+/).filter(Boolean);
    const userInitials = nameParts.length > 1
        ? `${nameParts[0][0]}${nameParts[nameParts.length - 1][0]}`.toUpperCase()
        : (nameParts[0]?.[0] || 'S').toUpperCase();

    const [activeView, setActiveView] = useState('dashboard');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [editingId, setEditingId] = useState(null);
    const [titleNumber, setTitleNumber] = useState('');
    const [deedPlanNumber, setDeedPlanNumber] = useState('');
    const [locationWard, setLocationWard] = useState('');
    const [county, setCounty] = useState('Nairobi');
    const [subCountyFilter, setSubCountyFilter] = useState('');
    const [landUse, setLandUse] = useState('Residential');
    const [tenureType, setTenureType] = useState('Freehold');
    const [leaseTermYears, setLeaseTermYears] = useState('99');
    const [ownerIdNumber, setOwnerIdNumber] = useState('');
    const [encumbrances, setEncumbrances] = useState('NIL — No registered encumbrances');
    const [sizeAcres, setSizeAcres] = useState('');
    const [listingPrice, setListingPrice] = useState('');
    const [additionalNotes, setAdditionalNotes] = useState('');
    const [coordinates, setCoordinates] = useState({ lat: -1.2921, lng: 36.8219 });
    const [mapFocus, setMapFocus] = useState(null);
    const [propertyImages, setPropertyImages] = useState([]);
    const [isProcessingImages, setIsProcessingImages] = useState(false);

    const [fileName, setFileName] = useState('');
    const [fileSizeLabel, setFileSizeLabel] = useState('');
    const [fileBase64, setFileBase64] = useState('');
    const [attestedAccurate, setAttestedAccurate] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    const [myProperties, setMyProperties] = useState([]);
    const [statusFilter, setStatusFilter] = useState('All');
    const [isLoadingProps, setIsLoadingProps] = useState(true);

    const [deedViewer, setDeedViewer] = useState({ open: false, propertyId: null, titleNumber: '' });
    const [certModal, setCertModal] = useState({ open: false, propertyId: null });
    const [deleteModal, setDeleteModal] = useState({ open: false, property: null, loading: false });
    const [transferModal, setTransferModal] = useState({ open: false, property: null, loading: false });
    const [togglingListId, setTogglingListId] = useState(null);

    const fetchMyProperties = useCallback(async () => {
        setIsLoadingProps(true);
        try {
            const { data } = await api.get('/properties/me');
            setMyProperties(Array.isArray(data) ? data : []);
        } catch {
            setMyProperties([]);
        } finally {
            setIsLoadingProps(false);
        }
    }, []);

    useEffect(() => {
        fetchMyProperties();
    }, [fetchMyProperties]);

    const resetForm = () => {
        setEditingId(null);
        setTitleNumber('');
        setDeedPlanNumber('');
        setLocationWard('');
        setCounty('Nairobi');
        setSubCountyFilter('');
        setLandUse('Residential');
        setTenureType('Freehold');
        setLeaseTermYears('99');
        setOwnerIdNumber('');
        setEncumbrances('NIL — No registered encumbrances');
        setSizeAcres('');
        setListingPrice('');
        setAdditionalNotes('');
        setCoordinates({ lat: -1.2921, lng: 36.8219 });
        setMapFocus(null);
        setPropertyImages([]);
        setFileName('');
        setFileSizeLabel('');
        setFileBase64('');
        setAttestedAccurate(false);
        setFormError('');
    };

    const handleStartCreate = () => {
        resetForm();
        setActiveView('add');
        setMobileMenuOpen(false);
    };

    const handleStartEdit = (prop) => {
        setEditingId(prop._id);
        setTitleNumber(prop.titleNumber || '');
        setDeedPlanNumber(prop.deedPlanNumber || '');
        setLocationWard(prop.locationWard || '');
        setCounty(prop.county || 'Nairobi');
        setSubCountyFilter('');
        setLandUse(prop.landUse || 'Residential');
        setTenureType(prop.tenureType || 'Freehold');
        setLeaseTermYears(String(prop.leaseTermYears || '99'));
        setOwnerIdNumber(prop.ownerIdNumber || '');
        setEncumbrances(prop.encumbrances || 'NIL — No registered encumbrances');
        setSizeAcres(String(prop.sizeAcres || ''));
        setListingPrice(String(prop.listingPrice || ''));
        setAdditionalNotes(prop.additionalNotes || '');
        const coords = prop.coordinates?.lat != null ? prop.coordinates : resolveKenyaCoordinates(prop.locationWard, prop.county);
        setCoordinates({ lat: coords.lat, lng: coords.lng });
        setMapFocus({ lat: coords.lat, lng: coords.lng, ts: Date.now() });
        setPropertyImages(prop.propertyImages?.length ? prop.propertyImages : (prop.coverImage ? [prop.coverImage] : []));
        setFileName(prop.deedFileName || (prop.hasDeed ? 'Existing deed attached' : ''));
        setFileSizeLabel('');
        setFileBase64('');
        setAttestedAccurate(false);
        setFormError('');
        setActiveView('add');
    };

    const sellerSubCounties = getSubCountiesForCounty(county);
    const sellerWardEntries = getWardEntriesForCounty(county);
    const filteredSellerWards = subCountyFilter
        ? sellerWardEntries.filter((w) => w.subCounty === subCountyFilter)
        : sellerWardEntries;
    const sellerCuratedExtras = (getCountyByName(county)?.wards || []).filter(
        (legacy) => !sellerWardEntries.some((w) => w.name.toLowerCase() === legacy.toLowerCase())
    );

    const handleLocationWardChange = (nextWard) => {
        setLocationWard(nextWard);
        if (!nextWard) return;

        const official = sellerWardEntries.find(
            (w) => w.name.toLowerCase() === String(nextWard).trim().toLowerCase()
        );
        if (official) {
            setSubCountyFilter(official.subCounty);
            setCoordinates({ lat: official.lat, lng: official.lng });
            setMapFocus({ lat: official.lat, lng: official.lng, ts: Date.now() });
            return;
        }

        const resolved = resolveKenyaCoordinates(nextWard, county);
        if (resolved.matched) {
            setCoordinates({ lat: resolved.lat, lng: resolved.lng });
            setMapFocus({ lat: resolved.lat, lng: resolved.lng, ts: Date.now() });
            setCounty(resolved.county);
        }
    };

    const handleCountyChange = (nextCounty) => {
        setCounty(nextCounty);
        setSubCountyFilter('');
        setLocationWard('');
        const cInfo = getCountyByName(nextCounty);
        if (cInfo) {
            setCoordinates({ lat: cInfo.lat, lng: cInfo.lng });
            setMapFocus({ lat: cInfo.lat, lng: cInfo.lng, ts: Date.now() });
        }
    };

    const handlePropertyImagesChange = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const remainingSlots = 4 - propertyImages.length;
        if (remainingSlots <= 0) {
            showToast('Maximum of 4 property photos allowed.', 'warning');
            return;
        }

        setIsProcessingImages(true);
        try {
            const selected = files.slice(0, remainingSlots);
            const compressed = await Promise.all(selected.map((f) => compressImageFile(f)));
            setPropertyImages((prev) => [...prev, ...compressed].slice(0, 4));
        } catch (err) {
            showToast(err.message || 'Could not process image.', 'error');
        } finally {
            setIsProcessingImages(false);
            e.target.value = '';
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 10 * 1024 * 1024) {
            setFormError('File is too large. Please upload a document under 10MB.');
            return;
        }

        const sizeKb = file.size / 1024;
        const sizeDisplay = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(2)} MB` : `${Math.round(sizeKb)} KB`;

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            setFileName(file.name);
            setFileSizeLabel(sizeDisplay);
            setFileBase64(String(reader.result || ''));
            setFormError('');
        };
        reader.onerror = () => {
            setFormError('Failed to read selected file.');
        };
    };

    const handleSaveOrSubmit = async (isDraft) => {
        setFormError('');
        if (!titleNumber.trim() || !locationWard.trim() || !sizeAcres || !listingPrice) {
            setFormError('Please fill in Title Number, Location/Ward, Size, and Asking Price.');
            return;
        }
        if (!isDraft && !fileBase64 && !editingId) {
            setFormError('Please upload a Title Deed document (PDF or image) before submitting.');
            return;
        }
        if (!isDraft && !attestedAccurate) {
            setFormError('Please confirm the Accuracy Attestation checkbox before submitting to the Registrar.');
            return;
        }

        setIsSubmitting(true);
        try {
            const sharedFields = {
                titleNumber,
                deedPlanNumber,
                locationWard,
                county,
                landUse,
                tenureType,
                leaseTermYears: tenureType === 'Leasehold' ? Number(leaseTermYears) || 99 : null,
                ownerIdNumber,
                encumbrances,
                sizeAcres: Number(sizeAcres),
                listingPrice: Number(listingPrice),
                additionalNotes,
                coordinates,
                propertyImages,
                coverImage: propertyImages[0] || ''
            };

            if (editingId) {
                const payload = {
                    ...sharedFields,
                    submitForVerification: !isDraft
                };
                if (fileBase64) {
                    payload.deedDocument = fileBase64;
                    payload.deedFileName = fileName;
                }
                const { data } = await api.put(`/properties/${editingId}`, payload);
                showToast(data.message || 'Listing updated!', 'success');
            } else {
                const { data } = await api.post('/properties/add', {
                    ...sharedFields,
                    deedDocument: fileBase64,
                    deedFileName: fileName,
                    isDraft
                });
                showToast(data.message || 'Listing saved!', 'success');
            }

            resetForm();
            await fetchMyProperties();
            setActiveView('list');
        } catch (error) {
            setFormError(error.response?.data?.message || 'Submission failed. Please verify all fields.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteModal.property) return;
        setDeleteModal((prev) => ({ ...prev, loading: true }));
        try {
            await api.delete(`/properties/${deleteModal.property._id}`);
            showToast('Listing deleted.', 'success');
            setDeleteModal({ open: false, property: null, loading: false });
            await fetchMyProperties();
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to delete listing.', 'error');
            setDeleteModal((prev) => ({ ...prev, loading: false }));
        }
    };

    const handleConfirmTransfer = async (recipientEmail) => {
        if (!transferModal.property) return;
        setTransferModal((prev) => ({ ...prev, loading: true }));
        try {
            const { data } = await api.post(`/properties/transfer/${transferModal.property._id}`, {
                newOwnerEmail: recipientEmail
            });
            showToast(data.message || 'Ownership transfer initiated!', 'success');
            setTransferModal({ open: false, property: null, loading: false });
            await fetchMyProperties();
        } catch (err) {
            showToast(err.response?.data?.message || 'Transfer failed.', 'error');
            setTransferModal((prev) => ({ ...prev, loading: false }));
        }
    };

    const handleToggleMarketplaceListing = async (prop) => {
        if (!prop?._id) return;
        const nextListed = !prop.isListedForSale;
        setTogglingListId(prop._id);
        try {
            const { data } = await api.patch(`/properties/${prop._id}/listing-status`, {
                isListedForSale: nextListed
            });
            setMyProperties((prev) =>
                prev.map((item) => (item._id === prop._id ? (data.property || { ...item, isListedForSale: nextListed }) : item))
            );
            showToast(
                data.message || (nextListed ? 'Listed on Buyer marketplace!' : 'Unlisted from Buyer marketplace.'),
                nextListed ? 'success' : 'info'
            );
        } catch (err) {
            showToast(err.response?.data?.message || 'Unable to update listing visibility.', 'error');
        } finally {
            setTogglingListId(null);
        }
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const totalListings = myProperties.length;
    const totalValue = myProperties.reduce((sum, p) => sum + (Number(p.listingPrice) || 0), 0);
    const verifiedCount = myProperties.filter((p) => p.status === 'Verified').length;
    const pendingCount = myProperties.filter((p) => p.status === 'Pending').length;
    const draftCount = myProperties.filter((p) => p.status === 'Draft').length;
    const rejectedCount = myProperties.filter((p) => p.status === 'Rejected').length;

    const filteredProperties = statusFilter === 'All'
        ? myProperties
        : myProperties.filter((p) => p.status === statusFilter);

    const numericSize = Number(sizeAcres) || 0;
    const numericPrice = Number(listingPrice) || 0;
    const computedHectares = numericSize > 0 ? (numericSize * 0.404686).toFixed(4) : '0.0000';
    const computedSqm = numericSize > 0 ? Math.round(numericSize * 4046.86).toLocaleString() : '0';
    const computedPricePerAcre = numericSize > 0 && numericPrice > 0
        ? Math.round(numericPrice / numericSize).toLocaleString()
        : '0';

    const statusBadge = (status) => {
        if (status === 'Verified') return 'bg-green-100 text-green-800 border-green-200';
        if (status === 'Rejected') return 'bg-red-100 text-red-700 border-red-200';
        if (status === 'Draft') return 'bg-slate-100 text-slate-700 border-slate-200';
        return 'bg-amber-100 text-amber-800 border-amber-200';
    };

    const SidebarContent = (
        <div className="flex flex-col h-full justify-between">
            <div>
                <div className="p-6 border-b border-white/10">
                    <Link to="/" className="flex items-center">
                        <BrandLogo theme="dark" size="md" subtitle="Seller Portal" />
                    </Link>
                </div>

                <nav className="flex flex-col gap-1 px-3 mt-5">
                    <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80">
                        Portfolio &amp; Listings
                    </p>

                    <button
                        type="button"
                        onClick={() => { setActiveView('dashboard'); setMobileMenuOpen(false); }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeView === 'dashboard' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <LayoutDashboard size={18} /> Overview
                    </button>

                    <button
                        type="button"
                        onClick={() => { setActiveView('list'); setMobileMenuOpen(false); }}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeView === 'list' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <span className="flex items-center gap-3"><FileText size={18} /> My Properties</span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-black ${activeView === 'list' ? 'bg-[#002147] text-white' : 'bg-white/10 text-white'}`}>
                            {totalListings}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={handleStartCreate}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeView === 'add' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                        <PlusCircle size={18} /> {editingId ? 'Edit Listing' : 'Create Listing'}
                    </button>

                    <p className="px-3.5 pt-4 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400/80">
                        Desk &amp; Support
                    </p>

                    <button
                        type="button"
                        onClick={() => { setActiveView('inquiries'); setMobileMenuOpen(false); }}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                            activeView === 'inquiries' ? 'bg-[#f0a800] text-[#002147]' : 'text-slate-300 hover:bg-white/10 hover:text-white'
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
                            <p className="text-[11px] font-semibold text-[#f0a800] truncate">Property Seller</p>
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

    const isImageUpload = fileBase64.startsWith('data:image/');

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
                            Seller Portal <span className="mx-1">/</span>
                            <span className="text-[#002147]">
                                {activeView === 'add'
                                    ? (editingId ? 'Edit Listing' : 'Create Property Listing')
                                    : activeView === 'list'
                                        ? 'My Properties'
                                        : activeView === 'inquiries'
                                            ? 'Support & Inquiries'
                                            : 'Overview'}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleStartCreate}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#f0a800] px-4 py-2 text-xs font-black text-[#002147] hover:bg-[#d69500] cursor-pointer shadow-sm"
                    >
                        <PlusCircle size={15} /> Add Property
                    </button>
                </header>

                <div className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
                    {activeView === 'dashboard' && (
                        <div className="space-y-8">
                            <div>
                                <h2 className="text-2xl sm:text-3xl font-black text-[#002147]">Seller Portfolio Overview</h2>
                                <p className="text-sm text-[#8d7f5e] mt-1">
                                    Submit accurate land particulars &amp; Title Deeds for Chief Registrar verification, track status, and manage transfers.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                                <div className="bg-white p-6 rounded-2xl border border-[#e7e3da] shadow-sm">
                                    <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider mb-1">Total Listings</p>
                                    <h3 className="text-3xl font-black text-[#002147]">{isLoadingProps ? '–' : totalListings}</h3>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-[#e7e3da] shadow-sm">
                                    <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider mb-1">Portfolio Value</p>
                                    <h3 className="text-2xl sm:text-3xl font-black text-[#002147]">
                                        {isLoadingProps ? '–' : `Ksh ${totalValue.toLocaleString()}`}
                                    </h3>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-[#e7e3da] shadow-sm">
                                    <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider mb-1">Verified &amp; Sealed</p>
                                    <h3 className="text-3xl font-black text-green-700">{isLoadingProps ? '–' : verifiedCount}</h3>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-[#e7e3da] shadow-sm">
                                    <p className="text-[#8d7f5e] text-xs font-bold uppercase tracking-wider mb-1">Pending / Action</p>
                                    <h3 className="text-3xl font-black text-[#d69500]">
                                        {isLoadingProps ? '–' : `${pendingCount} / ${draftCount + rejectedCount}`}
                                    </h3>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl border border-[#e7e3da] p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div>
                                    <h3 className="text-lg font-black text-[#002147]">Ready to verify a new parcel?</h3>
                                    <p className="text-sm text-[#8d7f5e] mt-0.5">
                                        Enter parcel particulars accurately and upload a clear PDF or image scan of the original Title Deed.
                                    </p>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setActiveView('list')}
                                        className="rounded-xl border border-[#e7e3da] px-4 py-2.5 text-sm font-bold text-[#002147] hover:bg-[#f8f7f5] cursor-pointer"
                                    >
                                        View My Listings
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleStartCreate}
                                        className="rounded-xl bg-[#002147] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#003366] cursor-pointer"
                                    >
                                        Create Listing
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeView === 'add' && (
                        <div className="space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-2xl sm:text-3xl font-black text-[#002147]">
                                        {editingId ? `Edit Listing — ${titleNumber}` : 'Create Verified Property Listing'}
                                    </h2>
                                    <p className="text-sm text-[#8d7f5e] mt-1">
                                        Ensure all particulars match your physical Title Deed so the Registrar can verify it smoothly.
                                    </p>
                                </div>
                                {editingId && (
                                    <button
                                        type="button"
                                        onClick={() => { resetForm(); setActiveView('list'); }}
                                        className="text-sm font-bold text-[#8d7f5e] hover:text-[#002147] cursor-pointer"
                                    >
                                        Cancel Edit
                                    </button>
                                )}
                            </div>

                            {formError && (
                                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold flex items-center gap-2.5">
                                    <AlertTriangle size={18} className="shrink-0" />
                                    {formError}
                                </div>
                            )}

                            <form
                                onSubmit={(e) => { e.preventDefault(); handleSaveOrSubmit(false); }}
                                className="grid grid-cols-1 lg:grid-cols-3 gap-6"
                            >
                                <div className="lg:col-span-2 space-y-6">
                                    {/* Step 1: Registry Particulars */}
                                    <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#e7e3da] space-y-5">
                                        <h3 className="text-base font-black text-[#002147] flex items-center gap-2 pb-3 border-b border-[#e7e3da]">
                                            <FileText className="text-[#f0a800]" size={18} /> 1. Registry &amp; Parcel Particulars
                                        </h3>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Title Number *
                                                </label>
                                                <input
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-bold"
                                                    placeholder="e.g. LR-10421/NBO"
                                                    required
                                                    value={titleNumber}
                                                    onChange={(e) => setTitleNumber(e.target.value)}
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Deed Plan / Folio No
                                                </label>
                                                <input
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold"
                                                    placeholder="e.g. DP-NBO-10421"
                                                    value={deedPlanNumber}
                                                    onChange={(e) => setDeedPlanNumber(e.target.value)}
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    County (All 47 Kenyan Counties) *
                                                </label>
                                                <select
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold cursor-pointer"
                                                    value={county}
                                                    onChange={(e) => handleCountyChange(e.target.value)}
                                                >
                                                    {KENYA_REGIONS.filter((r) => r.id !== 'All Kenya').map((reg) => (
                                                        <optgroup key={reg.id} label={reg.label}>
                                                            {KENYA_COUNTIES.filter((c) => c.region === reg.id).map((c) => (
                                                                <option key={c.code} value={c.name}>
                                                                    {c.code} — {c.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    ))}
                                                </select>
                                                {getCountyByName(county) && (
                                                    <p className="mt-1 text-[11px] font-semibold text-[#8d7f5e]">
                                                        {getCountyByName(county).region} Region • {sellerWardEntries.length} Official Wards across {sellerSubCounties.length} Sub-Counties
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Sub-County / Constituency Filter
                                                </label>
                                                <select
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold cursor-pointer"
                                                    value={subCountyFilter}
                                                    onChange={(e) => setSubCountyFilter(e.target.value)}
                                                >
                                                    <option value="">All Sub-Counties in {county} ({sellerWardEntries.length} Wards)</option>
                                                    {sellerSubCounties.map((sc) => (
                                                        <option key={sc} value={sc}>{sc}</option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="sm:col-span-2">
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Official Ward in {county} *
                                                </label>
                                                <select
                                                    required
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-bold cursor-pointer"
                                                    value={locationWard}
                                                    onChange={(e) => handleLocationWardChange(e.target.value)}
                                                >
                                                    <option value="">
                                                        {subCountyFilter
                                                            ? `Select Official Ward in ${subCountyFilter} (${filteredSellerWards.length})`
                                                            : `Select Official Ward in ${county} (${sellerWardEntries.length})`}
                                                    </option>
                                                    {locationWard &&
                                                        !sellerWardEntries.some((w) => w.name.toLowerCase() === locationWard.toLowerCase()) &&
                                                        !sellerCuratedExtras.some((w) => w.toLowerCase() === locationWard.toLowerCase()) && (
                                                            <option value={locationWard}>{locationWard} (Current Parcel Ward)</option>
                                                        )}
                                                    {subCountyFilter ? (
                                                        filteredSellerWards.map((w) => (
                                                            <option key={`${w.subCounty}-${w.name}`} value={w.name}>
                                                                {w.name}
                                                            </option>
                                                        ))
                                                    ) : (
                                                        sellerSubCounties.map((sc) => (
                                                            <optgroup key={sc} label={sc}>
                                                                {sellerWardEntries
                                                                    .filter((w) => w.subCounty === sc)
                                                                    .map((w) => (
                                                                        <option key={`${sc}-${w.name}`} value={w.name}>
                                                                            {w.name}
                                                                        </option>
                                                                    ))}
                                                            </optgroup>
                                                        ))
                                                    )}
                                                    {sellerCuratedExtras.length > 0 && !subCountyFilter && (
                                                        <optgroup label="Curated Estates & Corridors">
                                                            {sellerCuratedExtras.map((extra) => (
                                                                <option key={`extra-${extra}`} value={extra}>
                                                                    {extra}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    )}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Tenure Type
                                                </label>
                                                <select
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold cursor-pointer"
                                                    value={tenureType}
                                                    onChange={(e) => setTenureType(e.target.value)}
                                                >
                                                    <option value="Freehold">Freehold</option>
                                                    <option value="Leasehold">Leasehold</option>
                                                </select>
                                            </div>

                                            {tenureType === 'Leasehold' ? (
                                                <div>
                                                    <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                        Lease Term (Years)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="999"
                                                        className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold"
                                                        value={leaseTermYears}
                                                        onChange={(e) => setLeaseTermYears(e.target.value)}
                                                    />
                                                </div>
                                            ) : (
                                                <div>
                                                    <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                        Owner ID / Reg. Ref
                                                    </label>
                                                    <input
                                                        className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold"
                                                        placeholder="National ID / Company Reg"
                                                        value={ownerIdNumber}
                                                        onChange={(e) => setOwnerIdNumber(e.target.value)}
                                                    />
                                                </div>
                                            )}

                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Land Use Category
                                                </label>
                                                <select
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold cursor-pointer"
                                                    value={landUse}
                                                    onChange={(e) => setLandUse(e.target.value)}
                                                >
                                                    <option value="Residential">Residential</option>
                                                    <option value="Commercial">Commercial</option>
                                                    <option value="Agricultural">Agricultural</option>
                                                    <option value="Mixed-Use">Mixed-Use</option>
                                                </select>
                                            </div>

                                            {tenureType === 'Leasehold' && (
                                                <div>
                                                    <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                        Owner ID / Reg. Ref
                                                    </label>
                                                    <input
                                                        className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold"
                                                        placeholder="National ID / Company Reg"
                                                        value={ownerIdNumber}
                                                        onChange={(e) => setOwnerIdNumber(e.target.value)}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Step 2: Area, Pricing & Notes */}
                                    <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#e7e3da] space-y-5">
                                        <h3 className="text-base font-black text-[#002147] pb-3 border-b border-[#e7e3da]">
                                            2. Area, Pricing &amp; Encumbrances
                                        </h3>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Size (Acres) *
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    min="0.01"
                                                    required
                                                    placeholder="0.50"
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold"
                                                    value={sizeAcres}
                                                    onChange={(e) => setSizeAcres(e.target.value)}
                                                />
                                                <p className="text-[11px] font-semibold text-[#8d7f5e] mt-1">
                                                    ≈ {computedHectares} Ha • {computedSqm} m²
                                                </p>
                                            </div>

                                            <div>
                                                <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                    Asking Price (Ksh) *
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    required
                                                    placeholder="22500000"
                                                    className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold"
                                                    value={listingPrice}
                                                    onChange={(e) => setListingPrice(e.target.value)}
                                                />
                                                <p className="text-[11px] font-semibold text-[#8d7f5e] mt-1">
                                                    ≈ Ksh {computedPricePerAcre} / acre
                                                </p>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                Registered Encumbrances / Charges
                                            </label>
                                            <input
                                                className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl px-4 py-3 focus:border-[#f0a800] outline-none font-semibold"
                                                value={encumbrances}
                                                onChange={(e) => setEncumbrances(e.target.value)}
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-[#8d7f5e] uppercase tracking-wider mb-1.5">
                                                Additional Notes (Optional)
                                            </label>
                                            <textarea
                                                rows={3}
                                                placeholder="Infrastructure, beacons, access road, or zoning remarks..."
                                                className="w-full bg-[#f8f7f5] border border-[#e7e3da] text-[#002147] rounded-xl p-4 focus:border-[#f0a800] outline-none resize-none text-sm font-medium"
                                                value={additionalNotes}
                                                onChange={(e) => setAdditionalNotes(e.target.value)}
                                            />
                                        </div>
                                    </div>

                                    {/* Step 2B: Pin Exact Location on Kenya Map */}
                                    <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#e7e3da] space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#e7e3da]">
                                            <h3 className="text-base font-black text-[#002147] flex items-center gap-2">
                                                <MapPin className="text-[#f0a800]" size={18} /> Pin Exact Parcel Location in Kenya
                                            </h3>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const res = resolveKenyaCoordinates(locationWard, county);
                                                    setCoordinates({ lat: res.lat, lng: res.lng });
                                                    setMapFocus({ lat: res.lat, lng: res.lng, ts: Date.now() });
                                                }}
                                                className="text-xs font-bold text-[#002147] hover:text-[#d69500] underline cursor-pointer"
                                            >
                                                Snap to Ward ({locationWard || 'Nairobi'})
                                            </button>
                                        </div>
                                        <KenyaPropertyMap
                                            mode="picker"
                                            value={coordinates}
                                            focusLocation={mapFocus}
                                            onChange={(nextCoords) => {
                                                setCoordinates(nextCoords);
                                            }}
                                            heightClass="h-[300px]"
                                        />
                                    </div>

                                    {/* Step 2C: Property Visuals Upload */}
                                    <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-[#e7e3da] space-y-4">
                                        <div className="flex items-center justify-between pb-3 border-b border-[#e7e3da]">
                                            <div>
                                                <h3 className="text-base font-black text-[#002147] flex items-center gap-2">
                                                    <ImagePlus className="text-[#f0a800]" size={18} /> Property Site Photos (Up to 4)
                                                </h3>
                                                <p className="text-xs text-[#8d7f5e] mt-0.5">
                                                    Clear parcel visuals help Buyers verify terrain, beacons, and road access.
                                                </p>
                                            </div>
                                            <span className="text-xs font-bold text-[#002147]">{propertyImages.length}/4</span>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                            {propertyImages.map((imgSrc, idx) => (
                                                <div key={`${imgSrc.slice(0, 24)}-${idx}`} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-[#e7e3da] bg-[#f8f7f5] group">
                                                    <img src={imgSrc} alt={`Site ${idx + 1}`} className="w-full h-full object-cover" />
                                                    {idx === 0 && (
                                                        <span className="absolute top-1.5 left-1.5 rounded bg-[#002147] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#f0a800]">
                                                            Cover
                                                        </span>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => setPropertyImages((prev) => prev.filter((_, i) => i !== idx))}
                                                        className="absolute top-1.5 right-1.5 rounded-full bg-red-600 p-1 text-white opacity-90 hover:opacity-100 cursor-pointer"
                                                        title="Remove photo"
                                                    >
                                                        <X size={12} />
                                                    </button>
                                                </div>
                                            ))}

                                            {propertyImages.length < 4 && (
                                                <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-[#e7e3da] bg-[#f8f7f5] hover:border-[#f0a800] flex flex-col items-center justify-center text-center p-2 cursor-pointer transition-colors">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        multiple
                                                        className="hidden"
                                                        onChange={handlePropertyImagesChange}
                                                    />
                                                    {isProcessingImages ? (
                                                        <Loader2 size={20} className="animate-spin text-[#002147]" />
                                                    ) : (
                                                        <>
                                                            <ImagePlus size={20} className="text-[#002147] mb-1" />
                                                            <span className="text-[11px] font-bold text-[#002147]">Add Photos</span>
                                                        </>
                                                    )}
                                                </label>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Step 3: Accurate Deed Upload + Attestation */}
                                <div className="space-y-5">
                                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#e7e3da] flex flex-col">
                                        <h3 className="text-base font-black text-[#002147] flex items-center gap-2 mb-2">
                                            <FileUp className="text-[#f0a800]" size={18} /> 3. Title Deed Upload
                                        </h3>
                                        <p className="text-xs text-[#8d7f5e] mb-4">
                                            Upload a clear scan of the original Title Deed (PDF, JPG, PNG, or WEBP, max 10MB).
                                        </p>

                                        <label className="cursor-pointer border-2 border-dashed border-[#e7e3da] bg-[#f8f7f5] rounded-xl hover:border-[#f0a800] transition-all flex flex-col items-center justify-center text-center p-5 min-h-[210px]">
                                            <input
                                                type="file"
                                                accept=".pdf,image/*"
                                                className="hidden"
                                                onChange={handleFileChange}
                                            />
                                            {isImageUpload ? (
                                                <div className="w-full space-y-2">
                                                    <img
                                                        src={fileBase64}
                                                        alt="Uploaded deed preview"
                                                        className="max-h-36 mx-auto rounded-lg border border-[#e7e3da] shadow-sm object-contain bg-white"
                                                    />
                                                    <p className="text-xs font-bold text-green-700 truncate">{fileName}</p>
                                                    {fileSizeLabel && <p className="text-[11px] text-[#8d7f5e]">{fileSizeLabel} • Ready</p>}
                                                </div>
                                            ) : fileName ? (
                                                <div className="w-full space-y-2">
                                                    <div className="h-12 w-12 mx-auto rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
                                                        <FileText size={24} />
                                                    </div>
                                                    <p className="text-sm font-bold text-green-700 break-words px-2">{fileName}</p>
                                                    <p className="text-xs text-[#8d7f5e]">
                                                        {fileSizeLabel ? `${fileSizeLabel} • ` : ''}Click to replace document
                                                    </p>
                                                </div>
                                            ) : (
                                                <>
                                                    <div className="h-12 w-12 rounded-full bg-white border border-[#e7e3da] flex items-center justify-center mb-3 text-[#002147] shadow-sm">
                                                        <UploadCloud size={24} />
                                                    </div>
                                                    <p className="text-sm font-bold text-[#002147] mb-1">Click to upload deed</p>
                                                    <p className="text-xs text-[#8d7f5e]">PDF, JPG, PNG, or WEBP</p>
                                                </>
                                            )}
                                        </label>

                                        <label className="mt-5 flex items-start gap-2.5 text-xs text-[#002147] font-semibold cursor-pointer bg-[#f8f7f5] p-3.5 rounded-xl border border-[#e7e3da]">
                                            <input
                                                type="checkbox"
                                                checked={attestedAccurate}
                                                onChange={(e) => setAttestedAccurate(e.target.checked)}
                                                className="mt-0.5 accent-[#002147] h-4 w-4 shrink-0"
                                            />
                                            <span>
                                                I certify that the uploaded Title Deed accurately matches the Title Number, acreage, and ownership particulars entered above.
                                            </span>
                                        </label>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full flex items-center justify-center gap-2 bg-[#f0a800] hover:bg-[#d69500] text-[#002147] font-black py-4 px-6 rounded-xl shadow-md transition-all disabled:opacity-70 cursor-pointer"
                                    >
                                        {isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
                                        {isSubmitting ? 'Submitting...' : editingId ? 'Resubmit for Verification' : 'Submit for Registrar Verification'}
                                    </button>

                                    <button
                                        type="button"
                                        disabled={isSubmitting}
                                        onClick={() => handleSaveOrSubmit(true)}
                                        className="w-full py-3.5 px-6 rounded-xl font-bold text-[#002147] bg-white border border-[#e7e3da] hover:border-[#002147] transition-all cursor-pointer disabled:opacity-60"
                                    >
                                        Save as Draft
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {activeView === 'list' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-2xl sm:text-3xl font-black text-[#002147]">My Properties</h2>
                                    <p className="text-sm text-[#8d7f5e] mt-1">
                                        Inspect uploaded scans, view sealed certificates on verified parcels, or fix rejected submissions.
                                    </p>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    {['All', 'Verified', 'Pending', 'Draft', 'Rejected'].map((st) => (
                                        <button
                                            key={st}
                                            type="button"
                                            onClick={() => setStatusFilter(st)}
                                            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                                                statusFilter === st
                                                    ? 'bg-[#002147] text-white'
                                                    : 'bg-white border border-[#e7e3da] text-[#002147] hover:border-[#f0a800]'
                                            }`}
                                        >
                                            {st}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl border border-[#e7e3da] shadow-sm overflow-hidden">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead className="bg-[#f8f7f5] border-b border-[#e7e3da]">
                                            <tr className="text-xs font-bold uppercase tracking-wider text-[#8d7f5e]">
                                                <th className="px-6 py-4">Property</th>
                                                <th className="px-6 py-4">Size &amp; Price</th>
                                                <th className="px-6 py-4">Status &amp; Certificate</th>
                                                <th className="px-6 py-4 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#e7e3da]">
                                            {isLoadingProps ? (
                                                <tr>
                                                    <td colSpan="4" className="p-10 text-center">
                                                        <Loader2 className="animate-spin mx-auto text-[#002147]" />
                                                    </td>
                                                </tr>
                                            ) : filteredProperties.length === 0 ? (
                                                <tr>
                                                    <td colSpan="4" className="p-10 text-center text-[#8d7f5e] text-sm">
                                                        No properties match this filter.
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredProperties.map((p) => (
                                                    <tr key={p._id} className="hover:bg-[#f8f7f5]/60 transition-colors">
                                                        <td className="px-6 py-4">
                                                            <div className="flex items-center gap-3">
                                                                {(p.coverImage || p.propertyImages?.[0]) && (
                                                                    <img
                                                                        src={p.coverImage || p.propertyImages[0]}
                                                                        alt={p.titleNumber}
                                                                        className="h-10 w-14 rounded-lg object-cover border border-[#e7e3da] shrink-0"
                                                                    />
                                                                )}
                                                                <div>
                                                                    <div className="font-black text-[#002147]">{p.titleNumber}</div>
                                                                    <div className="text-xs text-[#8d7f5e] mt-0.5">
                                                                        {p.locationWard}, {p.county || 'Nairobi'} • {p.tenureType || 'Freehold'}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4">
                                                            <div className="font-bold text-[#002147] text-sm">{p.sizeAcres} Acres</div>
                                                            <div className="text-xs text-[#8d7f5e]">
                                                                Ksh {Number(p.listingPrice || 0).toLocaleString()}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-4 max-w-xs">
                                                            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border ${statusBadge(p.status)}`}>
                                                                {p.status}
                                                            </span>
                                                            {p.status === 'Verified' && (
                                                                <span className={`ml-1.5 inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                                                    p.isListedForSale
                                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                        : 'bg-slate-100 text-slate-600 border-slate-200'
                                                                }`}>
                                                                    {p.isListedForSale ? 'Listed to Buyers' : 'Registry Only (Not Listed)'}
                                                                </span>
                                                            )}
                                                            {p.certificateNumber && p.status === 'Verified' && (
                                                                <p className="text-[11px] font-mono font-bold text-green-700 mt-1">
                                                                    {p.certificateNumber}
                                                                </p>
                                                            )}
                                                            {p.status === 'Rejected' && p.rejectionReason && (
                                                                <div className="mt-1.5 space-y-0.5">
                                                                    {p.rejectionCategory && (
                                                                        <p className="text-[10px] font-black uppercase tracking-wider text-red-800">
                                                                            {p.rejectionCategory}
                                                                        </p>
                                                                    )}
                                                                    <p className="text-xs text-red-600 font-semibold leading-snug">
                                                                        Reason: {p.rejectionReason}
                                                                    </p>
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-6 py-4 text-right">
                                                            <div className="flex flex-wrap items-center justify-end gap-2">
                                                                {p.hasDeed && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setDeedViewer({ open: true, propertyId: p._id, titleNumber: p.titleNumber })}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e7e3da] text-xs font-bold text-[#002147] hover:border-[#f0a800] cursor-pointer"
                                                                    >
                                                                        <Eye size={14} /> Uploaded Deed
                                                                    </button>
                                                                )}

                                                                {p.status === 'Verified' && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setCertModal({ open: true, propertyId: p._id })}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f0a800] text-xs font-black text-[#002147] hover:bg-[#d69500] cursor-pointer"
                                                                    >
                                                                        <Award size={14} /> Sealed Deed
                                                                    </button>
                                                                )}

                                                                {p.status !== 'Draft' && (
                                                                    <Link
                                                                        to={`/report/${encodeURIComponent(p.titleNumber)}`}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e7e3da] text-xs font-bold text-[#002147] hover:border-[#f0a800]"
                                                                    >
                                                                        Report
                                                                    </Link>
                                                                )}

                                                                {p.status === 'Verified' && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleToggleMarketplaceListing(p)}
                                                                        disabled={togglingListId === p._id}
                                                                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                                                                            p.isListedForSale
                                                                                ? 'border border-[#e7e3da] bg-[#f8f7f5] text-[#6e6248] hover:border-slate-400'
                                                                                : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                                                        }`}
                                                                    >
                                                                        {p.isListedForSale
                                                                            ? <><EyeOff size={13} /> Unlist</>
                                                                            : <><Store size={13} /> List to Buyers</>}
                                                                    </button>
                                                                )}

                                                                {p.status === 'Verified' && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setTransferModal({ open: true, property: p, loading: false })}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#002147] text-xs font-bold text-white hover:bg-[#003366] cursor-pointer"
                                                                    >
                                                                        <Send size={13} /> Transfer
                                                                    </button>
                                                                )}

                                                                {['Draft', 'Rejected'].includes(p.status) && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleStartEdit(p)}
                                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f0a800] text-xs font-black text-[#002147] hover:bg-[#d69500] cursor-pointer"
                                                                        >
                                                                            <Edit3 size={13} /> {p.status === 'Rejected' ? 'Fix & Resubmit' : 'Edit'}
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setDeleteModal({ open: true, property: p, loading: false })}
                                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                                                                        >
                                                                            <Trash2 size={13} /> Delete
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
                        </div>
                    )}

                    {activeView === 'inquiries' && (
                        <MyInquiriesPanel />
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

            <ConfirmModal
                isOpen={deleteModal.open}
                title="Delete Listing"
                description={`Are you sure you want to delete ${deleteModal.property?.titleNumber}? This cannot be undone.`}
                confirmLabel="Delete Listing"
                confirmTone="danger"
                isLoading={deleteModal.loading}
                onConfirm={handleConfirmDelete}
                onClose={() => setDeleteModal({ open: false, property: null, loading: false })}
            />

            <ConfirmModal
                isOpen={transferModal.open}
                title={`Initiate Ownership Transfer (${transferModal.property?.titleNumber || ''})`}
                description="Enter the registered LandGuard email address of the buyer/new owner. Once initiated, the parcel will enter Pending Registrar confirmation."
                confirmLabel="Initiate Transfer"
                confirmTone="primary"
                requireInput
                inputLabel="Recipient Registered Email"
                inputPlaceholder="buyer@example.com"
                minLength={5}
                isLoading={transferModal.loading}
                onConfirm={handleConfirmTransfer}
                onClose={() => setTransferModal({ open: false, property: null, loading: false })}
            />
        </div>
    );
}
