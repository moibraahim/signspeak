'use client';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

export type WebcamFeedHandle = {
  getVideoElement: () => HTMLVideoElement | null;
};

type Props = {
  onError?: (msg: string) => void;
};

export const WebcamFeed = forwardRef<WebcamFeedHandle, Props>(
  function WebcamFeed({ onError }, ref) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [ready, setReady] = useState(false);

    useImperativeHandle(ref, () => ({
      getVideoElement: () => videoRef.current,
    }));

    useEffect(() => {
      let cancelled = false;
      let stream: MediaStream | null = null;

      async function start() {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            await videoRef.current.play();
            setReady(true);
          }
        } catch {
          const msg = 'يرجى السماح بالوصول إلى الكاميرا';
          setError(msg);
          onError?.(msg);
        }
      }
      start();

      return () => {
        cancelled = true;
        if (stream) stream.getTracks().forEach((t) => t.stop());
      };
    }, [onError]);

    return (
      <div className="relative w-full max-w-2xl aspect-video bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 ring-1 ring-[#00843D]/20">
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-300 p-6 text-center">
            {error}
          </div>
        ) : (
          <video
            ref={videoRef}
            className="w-full h-full object-cover scale-x-[-1]"
            muted
            playsInline
          />
        )}
        {!ready && !error && (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-500 text-sm">
            ...جاري تشغيل الكاميرا
          </div>
        )}
      </div>
    );
  },
);
