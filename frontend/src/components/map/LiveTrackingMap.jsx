import React, { useEffect, useRef, useState } from 'react';
import {
  MapContainer, TileLayer, Marker, Polyline, Popup, useMap, Circle, Tooltip
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, Gauge, MapPin, Target, Route, Clock, Zap, RefreshCw } from 'lucide-react';
import { formatDurationHuman, formatEtaHuman } from '../../utils/formatters';

// ── Fix default Leaflet icon broken by bundlers ──────────────────────────────
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// ── Custom div icons ─────────────────────────────────────────────────────────
const createTruckIcon = (speed = 0) => L.divIcon({
  className: '',
  html: `
    <div style="
      position:relative;
      width:42px; height:42px;
      background: linear-gradient(135deg, #06b6d4, #6366f1);
      border-radius:50%;
      border:3px solid #ffffff;
      box-shadow:0 0 18px rgba(6,182,212,0.7), 0 0 6px rgba(99,102,241,0.5);
      display:flex; align-items:center; justify-content:center;
      font-size:20px;
    ">
      🚚
      <div style="
        position:absolute; bottom:-6px; left:50%; transform:translateX(-50%);
        background:rgba(6,182,212,0.9); color:#fff; font-size:9px; font-weight:700;
        padding:1px 5px; border-radius:8px; white-space:nowrap;
      ">${speed} km/h</div>
    </div>`,
  iconSize: [42, 50],
  iconAnchor: [21, 25],
  popupAnchor: [0, -28],
});

const createPinIcon = (color, emoji) => L.divIcon({
  className: '',
  html: `
    <div style="
      width:36px; height:36px;
      background:${color};
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      border:3px solid #fff;
      box-shadow:0 4px 14px rgba(0,0,0,0.5);
      display:flex; align-items:center; justify-content:center;
    ">
      <span style="transform:rotate(45deg);font-size:16px;">${emoji}</span>
    </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -36],
});

// ── Fit bounds helper (inner component needs map context) ────────────────────
const FitBounds = ({ points }) => {
  const map = useMap();
  useEffect(() => {
    if (points && points.length > 1) {
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [points, map]);
  return null;
};

// ── Smooth vehicle pan ────────────────────────────────────────────────────────
const PanToVehicle = ({ position, follow }) => {
  const map = useMap();
  const prevPos = useRef(null);
  useEffect(() => {
    if (follow && position && position[0] && position[1]) {
      if (!prevPos.current ||
          Math.abs(prevPos.current[0] - position[0]) > 0.0001 ||
          Math.abs(prevPos.current[1] - position[1]) > 0.0001) {
        map.panTo(position, { animate: true, duration: 1.2 });
        prevPos.current = position;
      }
    }
  }, [position, follow, map]);
  return null;
};

// ── Main component ────────────────────────────────────────────────────────────
const LiveTrackingMap = ({
  vehicleLocation,
  routeGeometry,
  sourceCoords,
  destCoords,
  sourceName = 'Origin',
  destName = 'Destination',
  eta,
  remainingDistance,
  remainingDuration,
  tripStatus,
  onRecenter,
}) => {
  const [followVehicle, setFollowVehicle] = useState(false);
  const [mapStyle, setMapStyle] = useState('dark');

  // Derive coordinates
  const vehiclePos = vehicleLocation?.latitude && vehicleLocation?.longitude
    ? [vehicleLocation.latitude, vehicleLocation.longitude]
    : null;

  const sourcePos = sourceCoords?.lat && sourceCoords?.lng
    ? [sourceCoords.lat, sourceCoords.lng]
    : [20.5937, 78.9629]; // India centre default

  const destPos = destCoords?.lat && destCoords?.lng
    ? [destCoords.lat, destCoords.lng]
    : null;

  const centre = vehiclePos || sourcePos;

  // All points for fitBounds
  const allPoints = [
    sourcePos,
    ...(destPos ? [destPos] : []),
    ...(vehiclePos ? [vehiclePos] : []),
    ...(routeGeometry || []),
  ].filter(Boolean);

  // Tile layer options
  const tileLayers = {
    dark: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attr: '&copy; CARTO &copy; OpenStreetMap contributors',
    },
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attr: '&copy; Esri &copy; OpenStreetMap contributors',
    },
    streets: {
      url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      attr: '&copy; CARTO &copy; OpenStreetMap contributors',
    },
  };

  const tile = tileLayers[mapStyle];

  const durationText = remainingDuration != null ? formatDurationHuman(remainingDuration) : null;
  const etaDisplay = eta
    ? `${new Date(eta).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${durationText ? ` (${durationText})` : ''}`
    : '--:--';

  const isInTransit = tripStatus === 'In Transit';
  const hasActiveTrip = tripStatus === 'In Transit' || tripStatus === 'Scheduled';

  // Estimated progress percentage along route
  const progressPct = isInTransit && remainingDistance != null && routeGeometry?.length
    ? Math.min(100, Math.max(0, Math.round(100 - (remainingDistance / (remainingDistance + 0.01)) * 100)))
    : 0;

  return (
    <div style={{ position: 'relative', width: '100%', height: '540px', borderRadius: '20px', overflow: 'hidden', border: '1px solid rgba(99,102,241,0.3)', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>

      {/* ── Leaflet map ── */}
      <MapContainer
        center={centre}
        zoom={7}
        style={{ width: '100%', height: '100%' }}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer url={tile.url} attribution={tile.attr} maxZoom={19} />

        {/* Fit to all route points once */}
        {allPoints.length > 1 && <FitBounds points={allPoints} />}

        {/* Follow vehicle */}
        {vehiclePos && <PanToVehicle position={vehiclePos} follow={followVehicle} />}

        {/* Route polyline (only for active trip) */}
        {hasActiveTrip && routeGeometry && routeGeometry.length > 1 && (
          <>
            {/* Shadow glow */}
            <Polyline
              positions={routeGeometry}
              pathOptions={{ color: '#6366f1', weight: 10, opacity: 0.18 }}
            />
            {/* Main line */}
            <Polyline
              positions={routeGeometry}
              pathOptions={{ color: '#818cf8', weight: 4, opacity: 0.9, dashArray: isInTransit ? null : '8 6' }}
            />
          </>
        )}

        {/* Origin marker (only for active trip) */}
        {hasActiveTrip && sourceCoords?.lat && sourceCoords?.lng && (
          <Marker position={sourcePos} icon={createPinIcon('#10b981', '🟢')}>
            <Popup>
              <strong>📍 Origin</strong><br />{sourceName}
            </Popup>
            <Tooltip permanent direction="top" offset={[0, -38]}>
              <span style={{ fontSize: '0.75rem' }}>{sourceName}</span>
            </Tooltip>
          </Marker>
        )}

        {/* Destination marker & geofence (only for active trip) */}
        {hasActiveTrip && destPos && (
          <>
            <Marker position={destPos} icon={createPinIcon('#ef4444', '🔴')}>
              <Popup>
                <strong>🏁 Destination</strong><br />{destName}
              </Popup>
              <Tooltip permanent direction="top" offset={[0, -38]}>
                <span style={{ fontSize: '0.75rem' }}>{destName}</span>
              </Tooltip>
            </Marker>
            {/* Geofence ring at destination */}
            <Circle
              center={destPos}
              radius={800}
              pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.08, weight: 1.5, dashArray: '6 4' }}
            />
          </>
        )}

        {/* Live vehicle marker */}
        {vehiclePos && (
          <Marker position={vehiclePos} icon={createTruckIcon(vehicleLocation?.speed ?? 0)}>
            <Popup>
              <div style={{ minWidth: '160px' }}>
                <strong>🚚 Fleet Vehicle</strong><br />
                <span>Speed: {vehicleLocation?.speed ?? 0} km/h</span><br />
                {remainingDistance != null && <span>Remaining: {remainingDistance} km</span>}<br />
                {eta && <span>ETA: {etaDisplay}</span>}
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* ── Top-right telemetry HUD ── */}
      <div style={{
        position: 'absolute', top: '16px', right: '16px', zIndex: 1000,
        background: 'rgba(10, 15, 30, 0.88)', backdropFilter: 'blur(14px)',
        border: '1px solid rgba(99,102,241,0.3)', borderRadius: '16px',
        padding: '16px 20px', minWidth: '230px',
        boxShadow: '0 10px 40px rgba(0,0,0,0.6)',
        color: '#f1f5f9',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isInTransit ? '#10b981' : '#6366f1', boxShadow: isInTransit ? '0 0 8px #10b981' : 'none', animation: isInTransit ? 'pulse 1.5s infinite' : 'none' }} />
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#38bdf8', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            {isInTransit ? 'Live GPS Tracking' : 'Fleet Navigator'}
          </span>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
          {[
            { icon: Gauge, label: 'Speed', value: vehicleLocation?.speed != null ? `${vehicleLocation.speed} km/h` : '— km/h', color: '#06b6d4' },
            { icon: Route, label: 'Remaining', value: remainingDistance != null ? `${remainingDistance} km` : '— km', color: '#818cf8' },
            { icon: Clock, label: 'ETA', value: etaDisplay, color: '#f59e0b' },
            { icon: Target, label: 'Destination', value: destName?.split(',')[0] || '—', color: '#ef4444' },
          ].map(({ icon: Icon, label, value, color }) => (
            <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '10px', padding: '8px 10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                <Icon size={12} color={color} />
                <span style={{ fontSize: '0.68rem', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        {isInTransit && (
          <div style={{ marginBottom: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b', marginBottom: '4px' }}>
              <span>Route progress</span>
              <span>{progressPct}%</span>
            </div>
            <div style={{ height: '4px', background: 'rgba(255,255,255,0.08)', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${progressPct}%`, background: 'linear-gradient(90deg, #6366f1, #06b6d4)', borderRadius: '4px', transition: 'width 1s ease' }} />
            </div>
          </div>
        )}

        {/* Coords */}
        {vehiclePos && (
          <div style={{ fontSize: '0.68rem', color: '#475569', fontFamily: 'monospace' }}>
            {vehiclePos[0].toFixed(5)}, {vehiclePos[1].toFixed(5)}
          </div>
        )}
      </div>

      {/* ── Bottom-left controls ── */}
      <div style={{
        position: 'absolute', bottom: '16px', left: '16px', zIndex: 1000,
        display: 'flex', flexDirection: 'column', gap: '8px',
      }}>
        {/* Follow vehicle toggle */}
        {vehiclePos && (
          <button
            onClick={() => setFollowVehicle(f => !f)}
            title={followVehicle ? 'Stop following vehicle' : 'Follow vehicle'}
            style={{
              background: followVehicle ? 'rgba(6,182,212,0.85)' : 'rgba(10,15,30,0.85)',
              border: '1px solid rgba(6,182,212,0.5)',
              borderRadius: '10px', padding: '8px 12px',
              color: '#f1f5f9', cursor: 'pointer',
              backdropFilter: 'blur(10px)',
              display: 'flex', alignItems: 'center', gap: '6px',
              fontSize: '0.78rem', fontWeight: 600,
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
              transition: 'all 0.2s',
            }}
          >
            <Navigation size={14} />
            {followVehicle ? 'Following' : 'Follow Vehicle'}
          </button>
        )}

        {/* Map style switcher */}
        <div style={{ display: 'flex', gap: '4px', background: 'rgba(10,15,30,0.85)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', padding: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.4)' }}>
          {['dark', 'streets', 'satellite'].map(style => (
            <button
              key={style}
              onClick={() => setMapStyle(style)}
              style={{
                background: mapStyle === style ? 'rgba(99,102,241,0.8)' : 'transparent',
                border: 'none', borderRadius: '7px', padding: '4px 9px',
                color: mapStyle === style ? '#fff' : '#94a3b8',
                fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer',
                textTransform: 'capitalize', transition: 'all 0.2s',
              }}
            >
              {style}
            </button>
          ))}
        </div>
      </div>

      {/* ── Pulse animation keyframes injected inline ── */}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.4); }
        }
      `}</style>
    </div>
  );
};

export default LiveTrackingMap;
