'use client';

import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, CircleMarker, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function bikerIcon(color, label) {
  const html = `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
      <div style="margin-bottom:4px;background:${color};color:#ffffff;font-size:10px;font-weight:700;
                  padding:2px 6px;border-radius:0;white-space:nowrap;
                  border:1px solid #000;letter-spacing:0.4px;text-transform:uppercase;">${label}</div>
      <div style="width:18px;height:18px;border-radius:0;background:${color};
                  border:2px solid #000;box-shadow:0 0 0 3px #fff, 0 0 0 5px #000;"></div>
    </div>`;
  return L.divIcon({
    html,
    className: 'biker-marker',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function FitBounds({ me, friend, follow }) {
  const map = useMap();
  useEffect(() => {
    if (!follow) return;
    if (me && friend) {
      const bounds = L.latLngBounds([me.lat, me.lng], [friend.lat, friend.lng]);
      map.fitBounds(bounds, { padding: [80, 80] });
    } else if (me) {
      map.setView([me.lat, me.lng], map.getZoom() < 15 ? 15 : map.getZoom(), { animate: true });
    } else if (friend) {
      map.setView([friend.lat, friend.lng], map.getZoom() < 15 ? 15 : map.getZoom(), { animate: true });
    }
  }, [me, friend, follow, map]);
  return null;
}

function DragHandler({ onDrag }) {
  const map = useMap();
  useEffect(() => {
    const handler = () => onDrag();
    map.on('dragstart', handler);
    return () => map.off('dragstart', handler);
  }, [map, onDrag]);
  return null;
}

function ZoomControl() {
  const map = useMap();
  useEffect(() => {
    const ctrl = L.control.zoom({ position: 'bottomright' });
    map.addControl(ctrl);
    return () => map.removeControl(ctrl);
  }, [map]);
  return null;
}

export default function MapView({ me, friend, myName, center, follow, onDrag }) {
  return (
    <MapContainer center={center} zoom={15} zoomControl={false} className="leaflet-map">
      <TileLayer
        attribution='&copy; OpenStreetMap contributors'
        url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
      />
      <FitBounds me={me} friend={friend} follow={follow} />
      <DragHandler onDrag={onDrag} />
      <ZoomControl />

      {me && (
        <>
          <Marker position={[me.lat, me.lng]} icon={bikerIcon('#000000', myName)} zIndexOffset={1000} />
          {typeof me.accuracy === 'number' && me.accuracy > 0 && (
            <CircleMarker
              center={[me.lat, me.lng]}
              radius={Math.min(Math.max(me.accuracy / 2, 6), 80)}
              pathOptions={{ color: '#000000', fillColor: '#000000', fillOpacity: 0.15, weight: 2 }}
            />
          )}
        </>
      )}
      {friend && (
        <>
          <Marker position={[friend.lat, friend.lng]} icon={bikerIcon('#444444', friend.name)} />
          {typeof friend.accuracy === 'number' && friend.accuracy > 0 && (
            <CircleMarker
              center={[friend.lat, friend.lng]}
              radius={Math.min(Math.max(friend.accuracy / 2, 6), 80)}
              pathOptions={{ color: '#444444', fillColor: '#444444', fillOpacity: 0.12, weight: 1, dashArray: '4 4' }}
            />
          )}
          {me && (
            <Polyline
              positions={[[me.lat, me.lng], [friend.lat, friend.lng]]}
              pathOptions={{ color: '#000000', weight: 2, dashArray: '6 8', opacity: 0.8 }}
            />
          )}
        </>
      )}
    </MapContainer>
  );
}
