// Google Analytics integration with cookie consent
// Replace 'G-XXXXXXXXXX' with your actual GA4 Measurement ID

const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || '';

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
    dataLayer: unknown[];
  }
}

let isInitialized = false;

export function initializeGA() {
  if (isInitialized || !GA_MEASUREMENT_ID) {
    return;
  }

  // Load the GA script
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  // Initialize gtag
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer.push(args);
  };

  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, {
    anonymize_ip: true,
    cookie_flags: 'SameSite=None;Secure',
  });

  isInitialized = true;
  console.log('[Analytics] Google Analytics initialized');
}

export function disableGA() {
  if (!GA_MEASUREMENT_ID) return;
  
  // Disable GA tracking
  (window as unknown as Record<string, boolean>)[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
  
  // Remove GA cookies
  const cookies = document.cookie.split(';');
  cookies.forEach(cookie => {
    const cookieName = cookie.split('=')[0].trim();
    if (cookieName.startsWith('_ga') || cookieName.startsWith('_gid') || cookieName.startsWith('_gat')) {
      document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
      document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${window.location.hostname};`;
    }
  });
  
  console.log('[Analytics] Google Analytics disabled');
}

export function trackPageView(path: string, title?: string) {
  if (!isInitialized || !window.gtag) return;
  
  window.gtag('event', 'page_view', {
    page_path: path,
    page_title: title || document.title,
  });
}

export function trackEvent(
  eventName: string,
  eventParams?: Record<string, unknown>
) {
  if (!isInitialized || !window.gtag) return;
  
  window.gtag('event', eventName, eventParams);
}

export function isGAInitialized() {
  return isInitialized;
}
