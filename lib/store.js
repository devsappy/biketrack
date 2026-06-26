// Simple in-memory store for live biker locations, keyed by room code.
// Kept on globalThis so it survives Next.js dev hot-reloads.
//
// NOTE: This lives in the server process memory. It works great for local dev
// and a single long-running Node server (`next start`). On serverless/edge
// platforms (where each request may hit a fresh instance) you'd swap this for a
// shared store such as Redis, Supabase Realtime, or Firebase.

const STALE_MS = 30_000; // drop a biker we haven't heard from in 30s

function getRooms() {
  if (!globalThis.__bikerRooms) {
    globalThis.__bikerRooms = new Map(); // room -> Map<bikerId, biker>
  }
  return globalThis.__bikerRooms;
}

export function updateLocation(room, biker) {
  const rooms = getRooms();
  if (!rooms.has(room)) rooms.set(room, new Map());
  const bikers = rooms.get(room);
  bikers.set(biker.id, {
    id: biker.id,
    name: biker.name || 'Rider',
    lat: biker.lat,
    lng: biker.lng,
    heading: biker.heading ?? null,
    speed: biker.speed ?? null,
    accuracy: biker.accuracy ?? null,
    updatedAt: Date.now(),
  });
}

export function getBikers(room, excludeId) {
  const rooms = getRooms();
  const bikers = rooms.get(room);
  if (!bikers) return [];
  const now = Date.now();
  const result = [];
  for (const [id, biker] of bikers) {
    if (now - biker.updatedAt > STALE_MS) {
      bikers.delete(id); // prune stale riders
      continue;
    }
    if (id === excludeId) continue;
    result.push(biker);
  }
  return result;
}

export function removeBiker(room, bikerId) {
  const rooms = getRooms();
  const bikers = rooms.get(room);
  if (bikers) {
    bikers.delete(bikerId);
    if (bikers.size === 0) rooms.delete(room);
  }
}
