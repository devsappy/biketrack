'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

function randomRoom() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [room, setRoom] = useState('');

  function go(code) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    const params = new URLSearchParams();
    if (name.trim()) params.set('name', name.trim());
    const qs = params.toString();
    router.push(`/ride/${clean}${qs ? `?${qs}` : ''}`);
  }

  return (
    <main className="landing">
      <div className="brand">
        <h1>
          Biker<span className="dot">Link</span>
        </h1>
      </div>
      <p className="tagline">
        Connect with your riding buddy and share your live location on the map.
        Create a ride, send the code, and roll out together.
      </p>

      <div className="card">
        <div className="field">
          <label htmlFor="name">Your name</label>
          <input
            id="name"
            placeholder="e.g. Alex"
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && go(randomRoom())}
          />
        </div>

        <button className="btn-primary" onClick={() => go(randomRoom())}>
          Start a new ride
        </button>

        <div className="divider">or join a ride</div>

        <div className="row">
          <input
            placeholder="Enter ride code"
            value={room}
            maxLength={8}
            onChange={(e) => setRoom(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === 'Enter' && go(room)}
            style={{ textTransform: 'uppercase', letterSpacing: '2px' }}
          />
          <button className="btn-ghost" onClick={() => go(room)}>
            Join
          </button>
        </div>

        <p className="hint">
          Open this on your phone, allow location access, and share the ride code
          with one friend. You&apos;ll both appear on the map in real time.
        </p>
      </div>

      <div className="features">
        <div className="feature">
          <span className="feature-icon">[1]</span>
          <div>
            <strong>Live GPS tracking</strong>
            <span>See your buddy move in real time, ~2.5s updates.</span>
          </div>
        </div>
        <div className="feature">
          <span className="feature-icon">[2]</span>
          <div>
            <strong>Speed &amp; distance</strong>
            <span>Live speed and the gap between you two, at a glance.</span>
          </div>
        </div>
        <div className="feature">
          <span className="feature-icon">[3]</span>
          <div>
            <strong>No sign-up</strong>
            <span>Just a ride code. No accounts, no setup. Free map tiles.</span>
          </div>
        </div>
      </div>
    </main>
  );
}
