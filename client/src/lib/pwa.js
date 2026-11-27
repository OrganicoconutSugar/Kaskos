import { useEffect, useState } from 'react';

let deferredPrompt = null;
const listeners = new Set();

function notify() {
  for (const fn of listeners) fn(deferredPrompt);
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

export function useInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState(deferredPrompt);
  useEffect(() => {
    setPromptEvent(deferredPrompt);
    listeners.add(setPromptEvent);
    return () => listeners.delete(setPromptEvent);
  }, []);
  const install = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    deferredPrompt = null;
    notify();
  };
  return { canInstall: Boolean(promptEvent), install };
}
