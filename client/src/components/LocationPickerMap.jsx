import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, LocateFixed, Search, Loader2 } from 'lucide-react';
import { geocodeLocationText, reverseGeocodeCoords, DEFAULT_LAHORE_COORDS } from '../utils/geoUtils';

const createPinIcon = () =>
  L.divIcon({
    className: 'rentedge-picker-pin',
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#111827;color:#fff;width:34px;height:34px;border-radius:9999px;border:3px solid #fff;box-shadow:0 6px 14px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;font-size:15px;">
          📍
        </div>
        <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid #111827;margin-top:-2px;"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0]
  });

const LocationPickerMap = ({
  locationText,
  onLocationTextChange,
  coordinates,
  onCoordinatesChange
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onCoordsRef = useRef(onCoordinatesChange);
  const onTextRef = useRef(onLocationTextChange);

  const [locating, setLocating] = useState(false);
  const [searching, setSearching] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    onCoordsRef.current = onCoordinatesChange;
    onTextRef.current = onLocationTextChange;
  }, [onCoordinatesChange, onLocationTextChange]);

  // Initialize Leaflet picker map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialLat = coordinates?.lat ?? DEFAULT_LAHORE_COORDS.lat;
    const initialLng = coordinates?.lng ?? DEFAULT_LAHORE_COORDS.lng;

    const map = L.map(containerRef.current, {
      center: [initialLat, initialLng],
      zoom: 13,
      scrollWheelZoom: false
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const marker = L.marker([initialLat, initialLng], {
      draggable: true,
      icon: createPinIcon()
    }).addTo(map);

    const updateFromLatLng = async (lat, lng, shouldReverse = true) => {
      const rounded = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
      onCoordsRef.current?.(rounded, true);

      if (shouldReverse) {
        const rev = await reverseGeocodeCoords(rounded.lat, rounded.lng);
        if (rev?.address && onTextRef.current) {
          onTextRef.current(rev.address, rev.city);
        }
      }
    };

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      setStatusMsg('Pin updated on map');
      updateFromLatLng(pos.lat, pos.lng, true);
    });

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      setStatusMsg('Pin placed on map');
      updateFromLatLng(lat, lng, true);
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Sync map & marker when coordinates change externally (e.g. Find on Map / GPS)
  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !coordinates) return;
    const { lat, lng } = coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    const current = markerRef.current.getLatLng();
    if (Math.abs(current.lat - lat) > 0.00005 || Math.abs(current.lng - lng) > 0.00005) {
      markerRef.current.setLatLng([lat, lng]);
      mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 13), { animate: true });
    }
  }, [coordinates?.lat, coordinates?.lng]);

  const handleFindOnMap = async () => {
    if (!locationText || !locationText.trim()) {
      setStatusMsg('Enter a city or neighborhood first.');
      return;
    }
    setSearching(true);
    setStatusMsg('');
    try {
      const result = await geocodeLocationText(locationText);
      if (result) {
        onCoordinatesChange({ lat: result.lat, lng: result.lng }, true);
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([result.lat, result.lng]);
          mapRef.current.setView([result.lat, result.lng], 13, { animate: true });
        }
        setStatusMsg(`Pinned near ${result.city || locationText}`);
      } else {
        setStatusMsg('Location not found — click directly on the map to drop a pin.');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setStatusMsg('GPS is not supported in this browser.');
      return;
    }

    setLocating(true);
    setStatusMsg('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));

        onCoordinatesChange({ lat, lng }, true);
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
          mapRef.current.setView([lat, lng], 15, { animate: true });
        }

        const rev = await reverseGeocodeCoords(lat, lng);
        if (rev?.address && onLocationTextChange) {
          onLocationTextChange(rev.address, rev.city);
          setStatusMsg(`Current location detected: ${rev.address}`);
        } else {
          setStatusMsg('Current GPS location pinned!');
        }
        setLocating(false);
      },
      () => {
        setStatusMsg('Location access denied. You can search or click on the map instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-gray-500 flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-gray-700" />
          <span>Pin exact pickup spot on map (click or drag pin)</span>
        </span>
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleFindOnMap}
            disabled={searching}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-[11px] font-semibold transition-colors disabled:opacity-60"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Find on Map</span>
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-900 hover:bg-black text-white text-[11px] font-semibold transition-colors disabled:opacity-60"
          >
            {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LocateFixed className="w-3.5 h-3.5" />}
            <span>{locating ? 'Locating...' : 'Use My Location'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden border border-gray-200 relative h-52 sm:h-60 bg-gray-100">
        <div ref={containerRef} className="w-full h-full z-0" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-gray-400">
        <span>
          Coordinates:{' '}
          <strong className="text-gray-600 font-mono">
            {coordinates?.lat?.toFixed(4)}, {coordinates?.lng?.toFixed(4)}
          </strong>
        </span>
        {statusMsg && <span className="text-emerald-700 font-medium">{statusMsg}</span>}
      </div>
    </div>
  );
};

export default LocationPickerMap;
