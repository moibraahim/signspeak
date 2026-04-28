export async function captureFrames(
  videoEl: HTMLVideoElement,
  count = 4,
  intervalMs = 500,
): Promise<string[]> {
  if (!videoEl.videoWidth || !videoEl.videoHeight) {
    throw new Error('Video element has no dimensions yet');
  }
  const canvas = document.createElement('canvas');
  canvas.width = videoEl.videoWidth;
  canvas.height = videoEl.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const frames: string[] = [];
  for (let i = 0; i < count; i++) {
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
    const base64 = dataUrl.split(',')[1] ?? '';
    if (base64) frames.push(base64);
    if (i < count - 1) {
      await new Promise((r) => setTimeout(r, intervalMs));
    }
  }
  return frames;
}
