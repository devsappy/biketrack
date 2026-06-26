'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const MapView = dynamic(() => import('./MapView'), {
  ssr: false,
  loading: () => <div className="center-msg">Loading map…</div>,
});

const POLL_MS = 2500;

function useBikerId() {
  const [id] = useState(() => {
    if (typeof window === 'undefined') return 'srv';
    let v = sessionStorage.getItem('bikerId');
    if (!v) {
      v = 'b_' + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('bikerId', v);
    }
    return v;
  });
  return id;
}

export default function RideClient({ room }) {
  const searchParams = useSearchParams();
  const myName = searchParams.get('name') || 'You';
  const myId = useBikerId();

  const [me, setMe] = useState(null);
  const [friend, setFriend] = useState(null);
  const [geoError, setGeoError] = useState('');
  const [connected, setConnected] = useState(false);
  const [follow, setFollow] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [acquiring, setAcquiring] = useState(true);
  const [lowAccuracy, setLowAccuracy] = useState(false);

  const meRef = useRef(null);
  meRef.current = me;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Geolocation is not supported by this browser.');
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGeoError('');
        setAcquiring(false);
        const accuracy = pos.coords.accuracy;
        setLowAccuracy(typeof accuracy === 'number' && accuracy > 5000);
        setMe({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          heading: pos.coords.heading,
          speed: pos.coords.speed,
          accuracy,
        });
      },
      (err) => {
        setAcquiring(false);
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Enable it in your browser/site settings to share your position.'
            : 'Could not get your location: ' + err.message
        );
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function tick() {
      const current = meRef.current;
      try {
        let others = [];
        if (current) {
          const res = await fetch('/api/location', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              room, id: myId, name: myName,
              lat: current.lat, lng: current.lng,
              heading: current.heading, speed: current.speed, accuracy: current.accuracy,
            }),
          });
          const data = await res.json();
          others = data.others || [];
        } else {
          const res = await fetch(`/api/location?room=${encodeURIComponent(room)}&id=${myId}`);
          const data = await res.json();
          others = data.others || [];
        }
        if (cancelled) return;
        setConnected(true);
        setFriend(others.length ? others[0] : null);
      } catch {
        if (!cancelled) setConnected(false);
      }
    }
    tick();
    const interval = setInterval(tick, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
      fetch(`/api/location?room=${encodeURIComponent(room)}&id=${myId}`, {
        method: 'DELETE', keepalive: true,
      }).catch(() => {});
    };
  }, [room, myId, myName]);

  const haveFix = Boolean(me || friend);

  const center = useMemo(() => {
    if (me) return [me.lat, me.lng];
    if (friend) return [friend.lat, friend.lng];
    return null;
  }, [me, friend]);

  const distance = useMemo(() => {
    if (!me || !friend) return null;
    return haversine(me.lat, me.lng, friend.lat, friend.lng);
  }, [me, friend]);

  const speedKmh =
    me && typeof me.speed === 'number' && me.speed >= 0
      ? Math.round(me.speed * 3.6)
      : null;

  function copyCode() {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    navigator.clipboard?.writeText(url).then(
      () => alert('Ride link copied — send it to your buddy!'),
      () => {}
    );
  }

  const onDrag = useCallback(() => setFollow(false), []);

  return (
    <div className="ride">
      <div className="topbar">
        <div className="left">
          <a href="/" className="exit" aria-label="Home">Exit</a>
          <span className="room-pill">
            Ride <b>{room}</b>
            <button className="copy-btn" onClick={copyCode}>Copy link</button>
          </span>
        </div>
        <div className="status">
          <span className={`led ${connected ? 'on' : ''}`} />
          {friend ? (
            <span className="status-friend">
              <span className="led friend" /> {friend.name} online
            </span>
          ) : (
            <span>Waiting for buddy…</span>
          )}
        </div>
      </div>

      {geoError && <div className="banner">{geoError}</div>}
      {lowAccuracy && !geoError && (
        <div className="banner warn">
          Low-accuracy location (likely Wi-Fi/IP based, not GPS). Turn on GPS /
          location services and use mobile data for a precise position.
        </div>
      )}

      <div className="map-wrap">
        {mounted && haveFix && center ? (
          <MapView
            me={me}
            friend={friend}
            myName={myName}
            center={center}
            follow={follow}
            onDrag={onDrag}
          />
        ) : (
          <div className="center-msg">
            {acquiring ? 'Acquiring GPS…' : 'Loading map…'}
            <div className="hint" style={{ marginTop: 8 }}>
              Make sure location access is allowed for this site.
            </div>
          </div>
        )}

        <div className="panel">
          <div className="stat">
            <div className="label">Your speed</div>
            <div className="value">{speedKmh != null ? `${speedKmh} km/h` : '—'}</div>
          </div>
          <div className="stat">
            <div className="label">Buddy distance</div>
            <div className="value">{distance != null ? formatDistance(distance) : '—'}</div>
          </div>
        </div>

        {!follow && (
          <button className="recenter" onClick={() => setFollow(true)}>
            Re-center
          </button>
        )}
      </div>
    </div>
  );
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function formatDistance(m) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 2 : 1)} km`;
}
