import { Capacitor } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();
export const isIOS = Capacitor.getPlatform() === 'ios';

export async function initCapacitor() {
  if (!isNative) return;

  document.documentElement.classList.add('native-app');
  if (isIOS) document.documentElement.classList.add('ios-app');

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#09090b' });
  } catch { /* optional plugin */ }

  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide();
  } catch { /* optional plugin */ }

  try {
    const { App } = await import('@capacitor/app');
    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) window.history.back();
    });
  } catch { /* optional plugin */ }
}

export function getApiBase() {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL.replace(/\/$/, '');
  }
  if (isNative) {
    // iOS Simulator reaches the Mac host at 127.0.0.1
    return 'http://127.0.0.1:3001/api';
  }
  return '/api';
}
