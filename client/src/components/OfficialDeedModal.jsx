import React, { useEffect, useState, useRef } from 'react';
import { Award, X, Printer, Loader2, AlertTriangle, FileSearch } from 'lucide-react';
import api from '../api/client';
import OfficialTitleDeed from './OfficialTitleDeed';
import OfficialSearchCertificate from './OfficialSearchCertificate';

function escapeHtmlText(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function OfficialDeedModalBody({ propertyId, initialData, onClose }) {
    const [certData, setCertData] = useState(initialData || null);
    const [loading, setLoading] = useState(!initialData);
    const [isPrinting, setIsPrinting] = useState(false);
    const [error, setError] = useState('');
    const certificateWrapRef = useRef(null);

    useEffect(() => {
        if (initialData || !propertyId) return;
        let active = true;

        api.get(`/properties/${propertyId}/certificate`)
            .then(({ data }) => {
                if (active) setCertData(data);
            })
            .catch((err) => {
                if (active) {
                    setError(err.response?.data?.message || 'Unable to load Official Title Certificate.');
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [propertyId, initialData]);

    const isSearch = Boolean(certData?.isOfficialSearch || certData?.documentType === 'official_search');

    const handlePrintA4 = () => {
        if (!certificateWrapRef.current || !certData) return;
        setIsPrinting(true);

        const existingFrame = document.getElementById('lg-a4-print-frame');
        if (existingFrame) existingFrame.remove();

        const iframe = document.createElement('iframe');
        iframe.id = 'lg-a4-print-frame';
        iframe.setAttribute('aria-hidden', 'true');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        iframe.style.visibility = 'hidden';
        document.body.appendChild(iframe);

        const docTitle = isSearch
            ? `${certData.titleNumber || 'LandGuard'} - Certificate of Official Search (${certData.searchReference || certData.certificateNumber || ''})`
            : `${certData.titleNumber || 'LandGuard'} - Certificate of Title (${certData.certificateNumber || ''})`;

        // Clone only active app styles (skip Leaflet CSS so print preview stays fast and clean)
        const styleTagsHtml = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
            .filter((el) => {
                if (el.tagName === 'LINK') {
                    const href = el.getAttribute('href') || '';
                    return !href.includes('leaflet');
                }
                return !(el.textContent || '').includes('.leaflet-container');
            })
            .map((el) => el.outerHTML)
            .join('\n');

        const certHtml = certificateWrapRef.current.innerHTML;
        const iframeDoc = iframe.contentWindow?.document;
        if (!iframeDoc) {
            setIsPrinting(false);
            iframe.remove();
            return;
        }

        iframeDoc.open();
        iframeDoc.write(`<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<base href="${window.location.origin}/" />
<title>${escapeHtmlText(docTitle)}</title>
${styleTagsHtml}
<style>
  @page {
    size: A4 portrait;
    margin: 7mm;
  }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .a4-print-sheet {
    width: 196mm;
    height: 283mm;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-sizing: border-box;
  }
  .a4-print-sheet > article {
    width: 100% !important;
    max-width: none !important;
    height: 100% !important;
    flex: 1 1 auto !important;
    margin: 0 !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    box-sizing: border-box !important;
  }
  .a4-print-sheet img {
    display: block;
  }
</style>
</head>
<body>
  <div class="a4-print-sheet">${certHtml}</div>
</body>
</html>`);
        iframeDoc.close();

        const triggerPrint = () => {
            const win = iframe.contentWindow;
            if (!win) {
                setIsPrinting(false);
                iframe.remove();
                return;
            }

            const cleanup = () => {
                setIsPrinting(false);
                setTimeout(() => iframe.remove(), 500);
            };

            win.addEventListener('afterprint', cleanup, { once: true });
            win.focus();
            win.print();
            // Fallback cleanup if browser doesn't fire afterprint reliably
            setTimeout(cleanup, 60000);
        };

        const waitImages = Array.from(iframeDoc.images || []).map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise((res) => {
                img.onload = res;
                img.onerror = res;
                setTimeout(res, 600);
            });
        });

        const waitFonts = iframeDoc.fonts?.ready
            ? Promise.race([iframeDoc.fonts.ready, new Promise((res) => setTimeout(res, 450))])
            : Promise.resolve();

        Promise.all([...waitImages, waitFonts]).then(() => {
            setTimeout(triggerPrint, 60);
        });
    };

    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#002147]/80 backdrop-blur-sm p-3 sm:p-6">
            <div className="bg-[#f8f7f5] rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-[#e7e3da] overflow-hidden">
                <div className="no-print flex items-center justify-between px-6 py-4 border-b border-[#e7e3da] bg-white">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-xl ${isSearch ? 'bg-emerald-700 text-white' : 'bg-[#002147] text-[#f0a800]'}`}>
                            {isSearch ? <FileSearch size={20} /> : <Award size={20} />}
                        </div>
                        <div>
                            <h3 className="text-base sm:text-lg font-black text-[#002147] leading-none">
                                {isSearch ? 'Certificate of Official Search' : 'Official Sealed Title Certificate'}
                            </h3>
                            <p className="text-xs text-[#8d7f5e] mt-1 font-medium">
                                {isSearch
                                    ? `Due-Diligence Extract • ${certData?.searchReference || certData?.certificateNumber || ''}`
                                    : (certData?.certificateNumber || 'Verified LandGuard Digital Registry Record')}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {certData && (
                            <button
                                type="button"
                                onClick={handlePrintA4}
                                disabled={isPrinting}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[#f0a800] px-4 py-2 text-xs font-black text-[#002147] hover:bg-[#d69500] disabled:opacity-70 transition-colors cursor-pointer"
                            >
                                {isPrinting ? <Loader2 size={15} className="animate-spin" /> : <Printer size={15} />}
                                {isPrinting ? 'Preparing A4...' : 'Download / Print A4 PDF'}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            aria-label="Close certificate viewer"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-8">
                    {loading ? (
                        <div className="py-20 text-center text-[#002147]">
                            <Loader2 size={36} className="animate-spin mx-auto mb-3" />
                            <p className="text-sm font-bold">Loading official sealed certificate...</p>
                        </div>
                    ) : error ? (
                        <div className="max-w-md mx-auto bg-white rounded-2xl border border-[#e7e3da] p-8 text-center">
                            <AlertTriangle size={38} className="text-red-500 mx-auto mb-3" />
                            <h4 className="text-lg font-black text-[#002147] mb-1">Certificate Unavailable</h4>
                            <p className="text-sm text-[#8d7f5e]">{error}</p>
                        </div>
                    ) : certData ? (
                        <div ref={certificateWrapRef}>
                            {isSearch
                                ? <OfficialSearchCertificate data={certData} />
                                : <OfficialTitleDeed data={certData} />}
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

export default function OfficialDeedModal({ isOpen, propertyId, initialData = null, onClose }) {
    if (!isOpen) return null;

    return (
        <OfficialDeedModalBody
            key={propertyId || 'direct'}
            propertyId={propertyId}
            initialData={initialData}
            onClose={onClose}
        />
    );
}
