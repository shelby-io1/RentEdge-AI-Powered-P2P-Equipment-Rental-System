import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet marker icons default path in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapView = ({ equipmentList }) => {
  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);

  // Default center around Lahore / Attock region
  const defaultLat = 31.5204;
  const defaultLng = 74.3587;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      // Initialize Leaflet Map
      const map = L.map(mapContainerRef.current).setView([defaultLat, defaultLng], 12);

      // OpenStreetMap tile layer (100% free, zero API key)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);

      mapRef.current = map;
    }

    const map = mapRef.current;

    // Clear existing markers
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    // Add interactive custom markers for each equipment item
    equipmentList.forEach((item) => {
      const lat = item.location?.coordinates?.lat || defaultLat;
      const lng = item.location?.coordinates?.lng || defaultLng;

      // Custom marker icon with price pill badge
      const customIcon = L.divIcon({
        className: 'custom-map-pin',
        html: `
          <div class="bg-gray-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-lg border-2 border-white flex items-center gap-1 cursor-pointer hover:scale-110 transition-transform">
            <span>${item.icon || '📷'}</span>
            <span>Rs ${item.dailyRate?.toLocaleString()}</span>
          </div>
        `,
        iconSize: [80, 30],
        iconAnchor: [40, 15]
      });

      const popupContent = `
        <div style="min-width: 180px; font-family: sans-serif;">
          <div style="font-weight: bold; font-size: 13px; color: #111; margin-bottom: 2px;">
            ${item.title}
          </div>
          <div style="font-size: 11px; color: #666; margin-bottom: 6px;">
            📍 ${item.location?.address || 'Lahore'} · ${item.location?.distanceKm || 2.3} km
          </div>
          <div style="font-size: 12px; font-weight: bold; color: #000; margin-bottom: 8px;">
            Rs ${item.dailyRate?.toLocaleString()} <span style="font-weight: normal; color: #777; font-size: 10px;">/ day</span>
          </div>
          <a href="/equipment/${item._id}" style="display: block; text-align: center; background: #18181b; color: white; text-decoration: none; padding: 8px 14px; border-radius: 10px; font-size: 11px; font-weight: 600; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            View Details
          </a>
        </div>
      `;

      L.marker([lat, lng], { icon: customIcon })
        .addTo(map)
        .bindPopup(popupContent);
    });

  }, [equipmentList]);

  return (
    <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm relative h-[500px]">
      <div ref={mapContainerRef} className="w-full h-full z-0" />
      
      {/* Map Legend Overlay */}
      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-md border border-gray-200 text-xs font-semibold text-gray-800 z-10 flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>OpenStreetMap Live Geolocation</span>
      </div>
    </div>
  );
};

export default MapView;
