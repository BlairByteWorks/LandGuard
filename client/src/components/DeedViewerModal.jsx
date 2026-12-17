import React, { useEffect, useState } from 'react';
import { FileText, X, ZoomIn, ZoomOut, RotateCcw, Download, Loader2, AlertTriangle } from 'lucide-react';
import api from '../api/client';

function DeedViewerBody({ propertyId, titleNumber, onClose }) {
    const [deedData, setDeedData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [zoom, setZoom] = useState(1);

    useEffect(() => {
        let active = true;

        api.get(`/properties/${propertyId}/deed`)
            .then(({ data }) => {
                if (active) setDeedData(data);
            })
            .catch((err) => {
                if (active) {
                    setError(err.response?.data?.message || 'Unable to load Title Deed document.');
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [propertyId]);

    const docUrl = deedData?.deedDocument || '';
    const isImage = docUrl.startsWith('data:image/');

    const handleDownload = () => {
        if (!docUrl) return;
        const link = document.createElement('a');
        link.href = docUrl;
        link.download = deedData?.deedFileName || `${titleNumber || 'title-deed'}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
    };

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#002147]/80 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col shadow-2xl border border-[#e7e3da] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-[#e7e3da] bg-[#f8f7f5]">
                    <div className="flex items-center gap-3">
                        <div className="bg-[#002147] text-[#f0a800] p-2.5 rounded-xl">
                            <FileText size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-[#002147] leading-none">
                                Title Deed Viewer {titleNumber ? `— ${titleNumber}` : ''}
                            </h3>
                            <p className="text-xs text-[#8d7f5e] mt-1 font-medium">
                                {deedData?.deedFileName || 'Official Uploaded Title Deed Record'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {isImage && (
                            <div className="flex items-center gap-1 bg-white border border-[#e7e3da] rounded-lg p-1 mr-1">
                                <button
                                    type="button"
                                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                                    className="p-1.5 text-[#002147] hover:bg-slate-100 rounded cursor-pointer"
                                    title="Zoom Out"
                                >
                                    <ZoomOut size={16} />
                                </button>
                                <span className="text-xs font-bold text-[#002147] px-2">
                                    {Math.round(zoom * 100)}%
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                                    className="p-1.5 text-[#002147] hover:bg-slate-100 rounded cursor-pointer"
                                    title="Zoom In"
                                >
                                    <ZoomIn size={16} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setZoom(1)}
                                    className="p-1.5 text-[#002147] hover:bg-slate-100 rounded cursor-pointer"
                                    title="Reset Zoom"
                                >
                                    <RotateCcw size={16} />
                                </button>
                            </div>
                        )}

                        {docUrl && (
                            <button
                                type="button"
                                onClick={handleDownload}
                                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#f0a800] text-[#002147] text-xs font-black hover:bg-[#d69500] transition-colors cursor-pointer"
                            >
                                <Download size={15} />
                                Download
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={onClose}
                            className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors cursor-pointer"
                            aria-label="Close document viewer"
                        >
                            <X size={22} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 bg-slate-100 p-4 sm:p-6 overflow-auto flex items-center justify-center">
                    {loading ? (
                        <div className="text-center text-[#002147]">
                            <Loader2 size={36} className="animate-spin mx-auto mb-3" />
                            <p className="text-sm font-bold">Decrypting &amp; loading deed record...</p>
                        </div>
                    ) : error ? (
                        <div className="text-center text-slate-600 max-w-md bg-white p-8 rounded-2xl border border-[#e7e3da]">
                            <AlertTriangle size={40} className="mx-auto mb-3 text-red-500" />
                            <p className="font-bold text-lg text-[#002147] mb-1">Document Unavailable</p>
                            <p className="text-sm text-[#8d7f5e]">{error}</p>
                        </div>
                    ) : isImage ? (
                        <div className="overflow-auto max-h-full max-w-full flex items-center justify-center p-2">
                            <img
                                src={docUrl}
                                alt={`Title deed for ${titleNumber || 'property'}`}
                                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                                className="max-w-full rounded-lg border border-slate-300 shadow-lg bg-white transition-transform duration-150"
                            />
                        </div>
                    ) : docUrl ? (
                        <iframe
                            src={docUrl}
                            title={`Title Deed ${titleNumber || ''}`}
                            className="w-full h-full rounded-lg border border-slate-300 shadow-inner bg-white"
                        />
                    ) : null}
                </div>

                <div className="px-6 py-3.5 border-t border-[#e7e3da] bg-[#f8f7f5] flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-5 py-2 bg-[#002147] hover:bg-[#003366] text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
                    >
                        Close Viewer
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function DeedViewerModal({ propertyId, titleNumber, isOpen, onClose }) {
    if (!isOpen || !propertyId) return null;

    return (
        <DeedViewerBody
            key={propertyId}
            propertyId={propertyId}
            titleNumber={titleNumber}
            onClose={onClose}
        />
    );
}
