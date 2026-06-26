# 🏍️ BikerLink - Live Ride Tracker

A Next.js app where **two bikers connect via a ride code and share their live
location on a map** in real time — no API key required.

## How it works

1. One rider taps **Start a new ride** → gets a 6-character ride code.
2. They share the link/code with their buddy.
3. The buddy enters the code and joins.
4. Both phones stream GPS location; each rider sees the other move on the map,
   with live speed and the distance between them.

The browser **Geolocation API** (`watchPosition`) tracks each rider, locations
are pushed to a Next.js **API route**, and the map polls every ~2.5s to update
positions. The map is rendered with **Leaflet + OpenStreetMap** (free, no key).

## Setup

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

> **Testing with two people:** Location sharing needs a secure context.
> `localhost` works for one device. To test across two phones, deploy (e.g.
> Vercel) or expose your dev server over HTTPS (e.g. `ngrok`), since browsers
> only grant geolocation over `https://` or `localhost`.

## Project structure

| Path | Purpose |
| --- | --- |
| `app/page.js` | Landing page — create or join a ride |
| `app/ride/[room]/RideClient.js` | Live map, GPS tracking, polling, UI |
| `app/api/location/route.js` | Receives/serves rider locations |
| `lib/store.js` | In-memory room → riders store |

## Notes & limitations

- **Storage is in-memory.** Great for local dev and a single long-running Node
  server (`next start`). On serverless platforms (Vercel functions, edge),
  memory isn't shared between instances — swap `lib/store.js` for Redis,
  Supabase Realtime, Firebase, or a WebSocket/Pusher backend for production.
- Riders are pruned after 30s of silence; the design supports more than two
  riders per room, but the UI focuses on the first buddy it sees.
- For lower latency than polling, move to WebSockets or Server-Sent Events.
