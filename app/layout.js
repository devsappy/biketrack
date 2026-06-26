import './globals.css';

export const metadata = {
  title: 'BikerLink — Live Ride Tracker',
  description: 'Two bikers connect with a room code and share live location on a map.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
