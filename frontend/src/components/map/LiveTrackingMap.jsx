import React, { useEffect, useRef } from 'react';
import { MapPin, Navigation, Compass, AlertCircle } from 'lucide-react';

const LiveTrackingMap = ({ 
  vehicleLocation, 
  routeGeometry, 
  sourceCoords, 
  destCoords, 
  sourceName, 
  destName,
  eta,
  remainingDistance
}) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const polylineRef = useRef(null);

  useEffect(() => {
    // Load Leaflet dynamically if not loaded
    if (!window.L) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => initMap();
      document.head.appendChild(script);
    } else {
      initMap();
    }

    function initMap() {
      if (!mapContainerRef.current || mapInstanceRef.current) return;

      const L = window.L;
      const initialLat = vehicleLocation?.latitude || sourceCoords?.lat || 37.7749;
      const initialLng = vehicleLocation?.longitude || sourceCoords?.lng || -122.4194;

      const map = L.map(mapContainerRef.current, {
        zoomControl: true
      }).setView([initialLat, initialLng], 8);

      // Dark Mode Tile Layer for ultra-sleek aesthetic
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://openstreetmap.org">OpenStreetMap</a>',
        maxZoom: 19
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Route Polyline & Markers
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;
    const L = window.L;
    const map = mapInstanceRef.current;

    // Draw Polyline Route
    if (polylineRef.current) {
      map.removeLayer(polylineRef.current);
      polylineRef.current = null;
    }

    if (routeGeometry && Array.isArray(routeGeometry) && routeGeometry.length > 0) {
      const polyline = L.polyline(routeGeometry, {
        color: '#6366f1',
        weight: 5,
        opacity: 0.85,
        lineJoin: 'round'
      }).addTo(map);
      polylineRef.current = polyline;
      map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
    }

    // Vehicle Marker
    if (vehicleLocation && vehicleLocation.latitude && vehicleLocation.longitude) {
      const vehicleLat = vehicleLocation.latitude;
      const vehicleLng = vehicleLocation.longitude;

      if (!markerRef.current) {
        const vehicleIcon = L.divIcon({
          className: 'custom-vehicle-marker',
          html: `<div style="
            background: linear-gradient(135deg, #06b6d4, #6366f1);
            width: 32px; height: 32px; border-radius: 50%;
            border: 3px solid #ffffff; box-shadow: 0 0 15px rgba(6, 182, 212, 0.6);
            display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;
          ">🚚</div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16]
        });

        markerRef.current = L.marker([vehicleLat, vehicleLng], { icon: vehicleIcon }).addTo(map);
      } else {
        markerRef.current.setLatLng([vehicleLat, vehicleLng]);
      }
    }
  }, [vehicleLocation, routeGeometry]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '420px', borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(99, 102, 241, 0.25)' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%', background: '#0f172a' }} />

      {/* Dynamic Floating Telemetry Overlay */}
      <div style={{
        position: 'absolute',
        top: '16px',
        right: '16px',
        zIndex: 1000,
        background: 'rgba(15, 23, 42, 0.85)',
        backdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        padding: '12px 18px',
        borderRadius: '12px',
        color: '#f8fafc',
        boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
        minWidth: '220px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Navigation size={18} color="#06b6d4" />
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#38bdf8' }}>Live GPS Stream</span>
        </div>
        
        <div style={{ fontSize: '0.8rem', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div><strong>Speed:</strong> {vehicleLocation?.speed ? `${vehicleLocation.speed} km/h` : '65 km/h (Active)'}</div>
          <div><strong>Remaining:</strong> {remainingDistance ? `${remainingDistance} km` : '18.4 km'}</div>
          <div><strong>Estimated ETA:</strong> {eta ? new Date(eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '25 mins'}</div>
        </div>
      </div>
    </div>
  );
};

export default LiveTrackingMap;
