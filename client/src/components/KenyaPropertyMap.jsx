import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Globe, Layers, MapPin } from 'lucide-react';
import { KENYA_CENTER, KENYA_BOUNDS, KENYA_REGIONS, resolveKenyaCoordinates, formatCoords } from '../utils/kenyaLocations';

const TILE_LAYERS = {
    street: {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors'
    },
    satellite: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri World Imagery'
    }
};

const escapeHtml = (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const buildStatusPinIcon = (status, isSelected) => {
    const color = status === 'Verified'
        ? '#16a34a'
        : status === 'Rejected'
            ? '#dc2626'
            : '#d97706';
    const ring = isSelected ? 'box-shadow:0 0 0 6px rgba(240,168,0,0.45);transform:scale(1.16);' : 'box-shadow:0 3px 10px rgba(0,33,71,0.35);';

    return L.divIcon({
        className: 'lg-custom-pin',
        html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${color};border:3px solid #ffffff;display:flex;align-items:center;justify-content:center;${ring}"><span style="width:8px;height:8px;border-radius:9999px;background:#ffffff;display:block;transform:rotate(45deg);"></span></div>`,
        iconSize: [28, 32],
        iconAnchor: [14, 30],
        popupAnchor: [0, -28]
    });
};

const buildPickerPinIcon = () => L.divIcon({
    className: 'lg-picker-pin',
    html: `<div style="width:32px;height:32px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#002147;border:3px solid #F0A800;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,33,71,0.45);"><span style="width:10px;height:10px;border-radius:9999px;background:#F0A800;display:block;transform:rotate(45deg);"></span></div>`,
    iconSize: [32, 36],
    iconAnchor: [16, 34]
});

export default function KenyaPropertyMap({
    mode = 'explore',
    properties = [],
    selectedPropertyId = null,
    singleFocus = false,
    onSelectProperty = null,
    onOpenReport = null,
    value = null,
    onChange = null,
    focusLocation = null,
    countyBounds = null,
    countyLabel = '',
    heightClass = 'h-[420px]'
}) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const tileLayerRef = useRef(null);
    const markersLayerRef = useRef(null);
    const pickerMarkerRef = useRef(null);
    const countyBoundaryLayerRef = useRef(null);
    const onChangeRef = useRef(onChange);
    const onSelectRef = useRef(onSelectProperty);
    const onOpenReportRef = useRef(onOpenReport);

    const [mapStyle, setMapStyle] = useState('street');
    const [selectedRegion, setSelectedRegion] = useState('All Kenya');

    useEffect(() => {
        onChangeRef.current = onChange;
        onSelectRef.current = onSelectProperty;
        onOpenReportRef.current = onOpenReport;
    });

    // Initialize Leaflet Map once
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return undefined;

        const initialLat = value?.lat ?? KENYA_CENTER.lat;
        const initialLng = value?.lng ?? KENYA_CENTER.lng;
        const initialZoom = mode === 'picker' && value?.lat != null ? 13 : 6;

        const map = L.map(containerRef.current, {
            center: [initialLat, initialLng],
            zoom: initialZoom,
            minZoom: 5,
            maxBounds: KENYA_BOUNDS,
            maxBoundsViscosity: 0.75
        });

        const layer = L.tileLayer(TILE_LAYERS.street.url, {
            attribution: TILE_LAYERS.street.attribution,
            maxZoom: 19
        }).addTo(map);

        const markersGroup = L.layerGroup().addTo(map);

        mapRef.current = map;
        tileLayerRef.current = layer;
        markersLayerRef.current = markersGroup;

        if (mode === 'picker') {
            const marker = L.marker([initialLat, initialLng], {
                draggable: true,
                icon: buildPickerPinIcon()
            }).addTo(map);

            marker.on('dragend', () => {
                const pos = marker.getLatLng();
                if (onChangeRef.current) {
                    onChangeRef.current({
                        lat: Number(pos.lat.toFixed(6)),
                        lng: Number(pos.lng.toFixed(6))
                    });
                }
            });

            map.on('click', (e) => {
                const { lat, lng } = e.latlng;
                marker.setLatLng([lat, lng]);
                if (onChangeRef.current) {
                    onChangeRef.current({
                        lat: Number(lat.toFixed(6)),
                        lng: Number(lng.toFixed(6))
                    });
                }
            });

            pickerMarkerRef.current = marker;
        }

        // Delegate clicks inside Leaflet popups for Report navigation
        const handlePopupClick = (e) => {
            const btn = e.target.closest('[data-report-title]');
            if (btn && onOpenReportRef.current) {
                const title = btn.getAttribute('data-report-title');
                if (title) onOpenReportRef.current(title);
            }
        };
        const el = containerRef.current;
        el.addEventListener('click', handlePopupClick);

        return () => {
            el.removeEventListener('click', handlePopupClick);
            map.remove();
            mapRef.current = null;
            tileLayerRef.current = null;
            markersLayerRef.current = null;
            pickerMarkerRef.current = null;
            countyBoundaryLayerRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode]);

    // Switch Street / Satellite tile layer
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;
        if (tileLayerRef.current) {
            map.removeLayer(tileLayerRef.current);
        }
        const cfg = TILE_LAYERS[mapStyle] || TILE_LAYERS.street;
        tileLayerRef.current = L.tileLayer(cfg.url, {
            attribution: cfg.attribution,
            maxZoom: 19
        }).addTo(map);
    }, [mapStyle]);

    // Sync picker marker position when controlled `value` changes
    useEffect(() => {
        if (mode !== 'picker' || !pickerMarkerRef.current || !mapRef.current) return;
        if (value?.lat != null && value?.lng != null) {
            pickerMarkerRef.current.setLatLng([value.lat, value.lng]);
        }
    }, [mode, value]);

    // Render dashed county boundary box & fit bounds when countyBounds changes in picker mode
    useEffect(() => {
        const map = mapRef.current;
        if (mode !== 'picker' || !map) return;

        if (countyBoundaryLayerRef.current) {
            map.removeLayer(countyBoundaryLayerRef.current);
            countyBoundaryLayerRef.current = null;
        }

        if (
            countyBounds &&
            countyBounds.minLat != null &&
            countyBounds.maxLat != null &&
            countyBounds.minLng != null &&
            countyBounds.maxLng != null
        ) {
            const boundsLatLng = [
                [countyBounds.minLat, countyBounds.minLng],
                [countyBounds.maxLat, countyBounds.maxLng]
            ];
            const rect = L.rectangle(boundsLatLng, {
                color: '#002147',
                weight: 2,
                dashArray: '6, 6',
                fillColor: '#f0a800',
                fillOpacity: 0.08
            }).addTo(map);
            if (countyLabel) {
                rect.bindTooltip(`${countyLabel} Registry Zone`, { sticky: true });
            }
            countyBoundaryLayerRef.current = rect;
            map.fitBounds(boundsLatLng, { padding: [24, 24], maxZoom: 12 });
        }
    }, [mode, countyBounds, countyLabel]);

    // Snap picker map smoothly when Ward focusLocation changes
    useEffect(() => {
        if (mode !== 'picker' || !mapRef.current || !focusLocation?.lat || !focusLocation?.lng) return;
        mapRef.current.flyTo([focusLocation.lat, focusLocation.lng], 13, { duration: 0.7 });
    }, [mode, focusLocation]);

    // Plot explore markers across Kenya
    useEffect(() => {
        if (mode !== 'explore' || !mapRef.current || !markersLayerRef.current) return;

        const group = markersLayerRef.current;
        group.clearLayers();

        const coordPoints = [];

        properties.forEach((prop) => {
            const rawCoords = prop.coordinates;
            const resolved = rawCoords?.lat != null && rawCoords?.lng != null
                ? { lat: Number(rawCoords.lat), lng: Number(rawCoords.lng) }
                : resolveKenyaCoordinates(prop.locationWard, prop.county);

            if (!Number.isFinite(resolved.lat) || !Number.isFinite(resolved.lng)) return;
            coordPoints.push([resolved.lat, resolved.lng]);

            const isSelected = selectedPropertyId && prop._id === selectedPropertyId;
            const marker = L.marker([resolved.lat, resolved.lng], {
                icon: buildStatusPinIcon(prop.status, isSelected)
            });

            const imgSrc = prop.coverImage || prop.propertyImages?.[0] || '';
            const statusColor = prop.status === 'Verified'
                ? '#15803d'
                : prop.status === 'Rejected'
                    ? '#b91c1c'
                    : '#b45309';

            const popupHtml = `
                <div style="width:230px;font-family:'Public Sans',sans-serif;">
                    ${imgSrc ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(prop.titleNumber)}" style="width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />` : ''}
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                        <strong style="color:#002147;font-size:13px;">${escapeHtml(prop.titleNumber)}</strong>
                        <span style="font-size:10px;font-weight:800;color:${statusColor};text-transform:uppercase;">${escapeHtml(prop.status)}</span>
                    </div>
                    <div style="font-size:11px;color:#64748b;margin-bottom:4px;">
                        ${escapeHtml(prop.locationWard)}, ${escapeHtml(prop.county || 'Kenya')} • ${escapeHtml(prop.sizeAcres)} Acres
                    </div>
                    <div style="font-size:13px;font-weight:800;color:#002147;margin-bottom:8px;">
                        Ksh ${Number(prop.listingPrice || 0).toLocaleString()}
                    </div>
                    ${onOpenReportRef.current ? `<button type="button" data-report-title="${escapeHtml(prop.titleNumber)}" style="width:100%;padding:6px 10px;border:none;border-radius:8px;background:#002147;color:#ffffff;font-size:11px;font-weight:700;cursor:pointer;">Inspect Trust Report</button>` : ''}
                </div>
            `;

            marker.bindPopup(popupHtml, { maxWidth: 250 });
            marker.on('click', () => {
                if (onSelectRef.current) onSelectRef.current(prop);
            });
            marker.addTo(group);

            if (isSelected) {
                mapRef.current.flyTo([resolved.lat, resolved.lng], 13, { duration: 0.7 });
                marker.openPopup();
            }
        });

        if (singleFocus && coordPoints.length === 1) {
            mapRef.current.setView(coordPoints[0], 14);
        } else if (!selectedPropertyId && coordPoints.length > 0) {
            const bounds = L.latLngBounds(coordPoints);
            mapRef.current.fitBounds(bounds, { padding: [45, 45], maxZoom: 11 });
        }
    }, [mode, properties, selectedPropertyId, singleFocus]);

    const handleResetKenyaView = () => {
        setSelectedRegion('All Kenya');
        if (!mapRef.current) return;
        mapRef.current.flyTo([KENYA_CENTER.lat, KENYA_CENTER.lng], 6, { duration: 0.7 });
    };

    const handleRegionJump = (regionId) => {
        setSelectedRegion(regionId);
        if (!mapRef.current) return;
        const target = KENYA_REGIONS.find((r) => r.id === regionId) || KENYA_REGIONS[0];
        mapRef.current.flyTo([target.lat, target.lng], target.zoom, { duration: 0.75 });
    };

    return (
        <div className="relative isolate z-0 rounded-2xl overflow-hidden border border-[#e7e3da] bg-slate-100 shadow-sm">
            <div ref={containerRef} className={`w-full ${heightClass} z-0`} />

            {/* Floating Map Controls */}
            <div className="no-print absolute top-3 right-3 z-[400] flex flex-wrap items-center justify-end gap-2 max-w-[calc(100%-3.5rem)]">
                {mode === 'explore' && (
                    <select
                        aria-label="Jump to Kenya region"
                        value={selectedRegion}
                        onChange={(e) => handleRegionJump(e.target.value)}
                        className="rounded-lg bg-white/95 border border-[#e7e3da] px-2.5 py-1.5 text-xs font-bold text-[#002147] shadow-md hover:border-[#f0a800] focus:outline-none cursor-pointer"
                    >
                        {KENYA_REGIONS.map((reg) => (
                            <option key={reg.id} value={reg.id}>{reg.label}</option>
                        ))}
                    </select>
                )}

                <button
                    type="button"
                    onClick={handleResetKenyaView}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 border border-[#e7e3da] px-3 py-1.5 text-xs font-bold text-[#002147] shadow-md hover:border-[#f0a800] cursor-pointer"
                >
                    <Globe size={14} className="text-[#f0a800]" /> Kenya View
                </button>

                <button
                    type="button"
                    onClick={() => setMapStyle((prev) => (prev === 'street' ? 'satellite' : 'street'))}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#002147]/95 px-3 py-1.5 text-xs font-bold text-white shadow-md hover:bg-[#003366] cursor-pointer"
                >
                    <Layers size={14} className="text-[#f0a800]" />
                    {mapStyle === 'street' ? 'Satellite' : 'Street Map'}
                </button>
            </div>

            {/* Bottom Legend / Picker Readout */}
            {mode === 'explore' ? (
                <div className="no-print bg-white border-t border-[#e7e3da] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-4 font-bold text-[#002147]">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-green-600 inline-block" /> Verified
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-amber-600 inline-block" /> Pending
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-red-600 inline-block" /> Rejected
                        </span>
                    </div>
                    <span className="text-[#8d7f5e] font-semibold">
                        Click any Kenyan pin to preview parcel &amp; status
                    </span>
                </div>
            ) : (
                <div className="no-print bg-white border-t border-[#e7e3da] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#002147]">
                        <MapPin size={14} className="text-[#f0a800]" />
                        Click anywhere in Kenya or drag the pin to position the parcel
                    </span>
                    <span className="font-mono font-bold text-[#002147] bg-[#f8f7f5] border border-[#e7e3da] px-2.5 py-1 rounded">
                        {formatCoords(value?.lat, value?.lng)}
                    </span>
                </div>
            )}
        </div>
    );
}
