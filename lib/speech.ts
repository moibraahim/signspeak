export function isSpeechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getVoices(): SpeechSynthesisVoice[] {
  if (!isSpeechAvailable()) return [];
  return window.speechSynthesis.getVoices();
}

export function onVoicesChanged(callback: () => void): () => void {
  if (!isSpeechAvailable()) return () => {};
  const handler = () => callback();
  window.speechSynthesis.addEventListener('voiceschanged', handler);
  return () =>
    window.speechSynthesis.removeEventListener('voiceschanged', handler);
}

export function speak(text: string, voiceName = '', rate = 1): void {
  if (!isSpeechAvailable()) return;
  if (!text.trim()) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = rate;
  if (voiceName) {
    const voice = getVoices().find((v) => v.name === voiceName);
    if (voice) utter.voice = voice;
  }
  window.speechSynthesis.speak(utter);
}
