'use client';
import { useRef } from 'react';
import { WebcamFeed, type WebcamFeedHandle } from '@/components/WebcamFeed';

export default function Home() {
  const ref = useRef<WebcamFeedHandle>(null);
  return (
    <main className="min-h-screen bg-black text-white flex items-center justify-center p-6">
      <WebcamFeed ref={ref} />
    </main>
  );
}
