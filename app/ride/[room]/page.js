import { Suspense } from 'react';
import RideClient from './RideClient';

export default function RidePage({ params }) {
  const room = decodeURIComponent(params.room || '').toUpperCase();
  return (
    <Suspense fallback={<div className="center-msg">Loading ride…</div>}>
      <RideClient room={room} />
    </Suspense>
  );
}
