import { NextResponse } from 'next/server';
import { updateLocation, getBikers, removeBiker } from '../../../lib/store';

// Always run dynamically — never cache location data.
export const dynamic = 'force-dynamic';

// POST: a biker pushes their current location, and gets back the *other*
// biker(s) in the same room.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { room, id, name, lat, lng, heading, speed, accuracy } = body || {};

  if (!room || !id || typeof lat !== 'number' || typeof lng !== 'number') {
    return NextResponse.json(
      { error: 'room, id, lat and lng are required' },
      { status: 400 }
    );
  }

  updateLocation(room, { id, name, lat, lng, heading, speed, accuracy });
  const others = getBikers(room, id);

  return NextResponse.json({ ok: true, others });
}

// GET: poll for everyone in a room (used when you just want to read, not push).
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const room = searchParams.get('room');
  const id = searchParams.get('id') || undefined;
  if (!room) {
    return NextResponse.json({ error: 'room is required' }, { status: 400 });
  }
  return NextResponse.json({ ok: true, others: getBikers(room, id) });
}

// DELETE: leave the room (best-effort cleanup when a biker disconnects).
export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const room = searchParams.get('room');
  const id = searchParams.get('id');
  if (room && id) removeBiker(room, id);
  return NextResponse.json({ ok: true });
}
