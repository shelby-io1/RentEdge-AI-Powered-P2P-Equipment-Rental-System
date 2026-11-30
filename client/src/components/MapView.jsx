import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Maximize2, Loader2 } from 'lucide-react';
import { resolveEquipmentCoordinates, PAKISTAN_CENTER } from '../utils/geoUtils';

// Fix Leaflet marker icons default path in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png'
});

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const MapView = ({ equipmentList = [], loading = false }) => {
  const navigate = useNavigate();
  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);
  const markersLayerRef = useRef(null);
  const userMarkerRef = useRef(null);

  const [locatingMe, setLocatingMe] = useState(false);

  // Resolve coordinates for every listing & gently spread exact overlaps so every pin is visible
  const pinnedItems = useMemo(() => {
    const coordCounts = new Map();

    return (equipmentList || []).map((item) => {
      const base = resolveEquipmentCoordinates(item);
      const bucketKey = `${base.lat.toFixed(4)},${base.lng.toFixed(4)}`;
      const indexInBucket = coordCounts.get(bucketKey) || 0;
      coordCounts.set(bucketKey, indexInBucket + 1);

      let lat = base.lat;
      let lng = base.lng;

      if (indexInBucket > 0) {
        // Golden-angle radial spread (~160m–350m) so overlapping pins form a clean cluster
        const angle = indexInBucket * 2.39996;
        const radius = 0.0016 * Math.sqrt(indexInBucket);
        lat += Math.cos(angle) * radius;
        lng += Math.sin(angle) * radius;
      }

      return { item, lat, lng };
    });
  }, [equipmentList]);

  const uniqueCitiesCount = useMemo(() => {
    const set = new Set();
    (equipmentList || []).forEach((item) => {
      const city = (item?.location?.city || item?.location?.address?.split(',').pop() || '').trim().toLowerCase();
      if (city) set.add(city);
    });
    return set.size;
  }, [equipmentList]);

  const fitAllPins = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pinnedItems.length === 0) {
      map.setView([PAKISTAN_CENTER.lat, PAKISTAN_CENTER.lng], 6, { animate: true });
      return;
    }

    if (pinnedItems.length === 1) {
      map.setView([pinnedItems[0].lat, pinnedItems[0].lng], 13, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(pinnedItems.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: 14,
      animate: true
    });
  }, [pinnedItems]);

  // Initialize Leaflet map once and clean up cleanly on unmount
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [PAKISTAN_CENTER.lat, PAKISTAN_CENTER.lng],
      zoom: 6
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    // Delegate popup "View Details" button clicks to React Router for instant SPA navigation
    const container = mapContainerRef.current;
    const handlePopupClick = (e) => {
      const btn = e.target.closest('.map-view-details-link');
      if (btn) {
        e.preventDefault();
        const eqId = btn.getAttribute('data-equipment-id');
        if (eqId) {
          navigate(`/equipment/${eqId}`);
        }
      }
    };
    container.addEventListener('click', handlePopupClick);

    return () => {
      container.removeEventListener('click', handlePopupClick);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      userMarkerRef.current = null;
    };
  }, [navigate]);

  // Render markers and auto-fit bounds whenever the resolved pins update
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    pinnedItems.forEach(({ item, lat, lng }) => {
      const priceText = Number(item.dailyRate || 0).toLocaleString();
      const safeIcon = escapeHtml(item.icon || '📷');
      const safeTitle = escapeHtml(item.title || 'Equipment');
      const safeCategory = escapeHtml(item.category || '');
      const locationLabel = escapeHtml(
        item.location?.address || item.location?.city || 'Pakistan'
      );
      const safeId = escapeHtml(item._id || '');
      const thumbUrl = item.images?.[0] ? escapeHtml(item.images[0]) : '';

      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
          <div style="display:inline-flex;align-items:center;gap:4px;white-space:nowrap;background:#111827;color:#ffffff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.22);transform:translate(-50%,-50%);cursor:pointer;">
            <span>${safeIcon}</span>
            <span>Rs ${priceText}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      });

      const thumbHtml = thumbUrl
        ? `<img src="${thumbUrl}" alt="${safeTitle}" style="width:100%;height:96px;object-fit:cover;border-radius:10px;margin-bottom:8px;display:block;background:#f3f4f6;" />`
        : '';

      const popupContent = `
        <div style="width:210px;font-family:system-ui,-apple-system,sans-serif;">
          ${thumbHtml}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:2px;">
            <span style="font-size:10px;font-weight:600;color:#4b5563;background:#f3f4f6;padding:2px 7px;border-radius:9999px;">${safeCategory}</span>
          </div>
          <div style="font-weight:700;font-size:13px;color:#111827;margin:4px 0 2px;line-height:1.25;">
            ${safeTitle}
          </div>
          <div style="font-size:11px;color:#6b7280;margin-bottom:6px;line-height:1.3;">
            📍 ${locationLabel}
          </div>
          <div style="font-size:13px;font-weight:800;color:#111827;margin-bottom:8px;">
            Rs ${priceText} <span style="font-weight:400;color:#6b7280;font-size:10px;">/ day</span>
          </div>
          <a href="/equipment/${safeId}" data-equipment-id="${safeId}" class="map-view-details-link" style="display:block;text-align:center;background:#111827;color:#ffffff;text-decoration:none;padding:8px 14px;border-radius:10px;font-size:11px;font-weight:600;box-shadow:0 2px 4px rgba(0,0,0,0.12);">
            View Details
          </a>
        </div>
      `;

      L.marker([lat, lng], { icon: customIcon })
        .addTo(layer)
        .bindPopup(popupContent, { maxWidth: 240 });
    });

    fitAllPins();
  }, [pinnedItems, fitAllPins]);

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    setLocatingMe(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const map = mapRef.current;
        if (map) {
          if (userMarkerRef.current) {
            map.removeLayer(userMarkerRef.current);
          }
          userMarkerRef.current = L.circleMarker([latitude, longitude], {
            radius: 8,
            color: '#ffffff',
            weight: 3,
            fillColor: '#2563eb',
            fillOpacity: 1
          })
            .addTo(map)
            .bindPopup('<strong>Your current location</strong>');
          map.setView([latitude, longitude], 13, { animate: true });
        }
        setLocatingMe(false);
      },
      () => {
        setLocatingMe(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-sm relative h-[440px] sm:h-[520px] lg:h-[580px]">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Loading Indicator */}
      {loading && (
        <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-20 flex items-center justify-center">
          <div className="bg-white px-4 py-2.5 rounded-2xl shadow-md border border-gray-200 flex items-center gap-2 text-xs font-semibold text-gray-800">
            <Loader2 className="w-4 h-4 animate-spin text-gray-900" />
            <span>Loading all gear locations...</span>
          </div>
        </div>
      )}

      {/* Top-Right Live Pin Counter */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-white/95 backdrop-blur-md px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-2xl shadow-md border border-gray-200 text-[11px] sm:text-xs font-semibold text-gray-800 z-10 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
        <span>
          {pinnedItems.length} {pinnedItems.length === 1 ? 'gear' : 'gears'}
          {uniqueCitiesCount > 0 ? ` · ${uniqueCitiesCount} ${uniqueCitiesCount === 1 ? 'city' : 'cities'}` : ''}
        </span>
      </div>

      {/* Bottom-Right Map Action Controls */}
      <div className="absolute bottom-4 right-3 sm:right-4 z-10 flex flex-col sm:flex-row items-end sm:items-center gap-2">
        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locatingMe}
          title="Center map on my current location"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 hover:bg-white text-gray-800 border border-gray-200 shadow-md text-[11px] font-semibold transition-all disabled:opacity-60"
        >
          {locatingMe ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LocateFixed className="w-3.5 h-3.5 text-blue-600" />}
          <span>Near Me</span>
        </button>

        <button
          type="button"
          onClick={fitAllPins}
          title="Zoom out to show all listed gear locations"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-900 hover:bg-black text-white shadow-md text-[11px] font-semibold transition-all"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Show All Pins</span>
        </button>
      </div>
    </div>
  );
};

export default MapView;
