import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCookieConsent } from '@/hooks/useCookieConsent';
import { initializeGA, disableGA, trackPageView } from '@/lib/analytics';

export function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const { isAnalyticsEnabled, hasConsented } = useCookieConsent();
  const location = useLocation();

  // Initialize or disable GA based on consent
  useEffect(() => {
    if (hasConsented) {
      if (isAnalyticsEnabled) {
        initializeGA();
      } else {
        disableGA();
      }
    }
  }, [isAnalyticsEnabled, hasConsented]);

  // Track page views
  useEffect(() => {
    if (isAnalyticsEnabled) {
      trackPageView(location.pathname + location.search);
    }
  }, [location, isAnalyticsEnabled]);

  // Listen for consent changes
  useEffect(() => {
    const handleConsentUpdate = (event: CustomEvent) => {
      const prefs = event.detail;
      if (prefs.analytics) {
        initializeGA();
        trackPageView(location.pathname + location.search);
      } else {
        disableGA();
      }
    };

    window.addEventListener('cookie-consent-updated', handleConsentUpdate as EventListener);
    return () => {
      window.removeEventListener('cookie-consent-updated', handleConsentUpdate as EventListener);
    };
  }, [location]);

  return <>{children}</>;
}
