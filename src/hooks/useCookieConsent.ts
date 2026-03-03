import { useState, useEffect, useCallback } from 'react';

export interface CookiePreferences {
  essential: boolean; // Always true, cannot be disabled
  analytics: boolean;
  marketing: boolean;
  functional: boolean;
}

const COOKIE_PREFERENCES_KEY = 'cookie-preferences';

const defaultPreferences: CookiePreferences = {
  essential: true,
  analytics: false,
  marketing: false,
  functional: false,
};

export function useCookieConsent() {
  const [preferences, setPreferences] = useState<CookiePreferences | null>(null);
  const [hasConsented, setHasConsented] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(COOKIE_PREFERENCES_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setPreferences({ ...parsed, essential: true }); // Essential always true
        setHasConsented(true);
      } catch {
        setPreferences(null);
        setHasConsented(false);
      }
    }
  }, []);

  const savePreferences = useCallback((newPreferences: CookiePreferences) => {
    const prefs = { ...newPreferences, essential: true }; // Essential always true
    localStorage.setItem(COOKIE_PREFERENCES_KEY, JSON.stringify(prefs));
    setPreferences(prefs);
    setHasConsented(true);

    // Dispatch custom event for analytics tracking
    window.dispatchEvent(new CustomEvent('cookie-consent-updated', { detail: prefs }));
  }, []);

  const acceptAll = useCallback(() => {
    savePreferences({
      essential: true,
      analytics: true,
      marketing: true,
      functional: true,
    });
  }, [savePreferences]);

  const declineAll = useCallback(() => {
    savePreferences({
      essential: true,
      analytics: false,
      marketing: false,
      functional: false,
    });
  }, [savePreferences]);

  const resetConsent = useCallback(() => {
    localStorage.removeItem(COOKIE_PREFERENCES_KEY);
    setPreferences(null);
    setHasConsented(false);
  }, []);

  const isAnalyticsEnabled = preferences?.analytics ?? false;
  const isMarketingEnabled = preferences?.marketing ?? false;
  const isFunctionalEnabled = preferences?.functional ?? false;

  return {
    preferences,
    hasConsented,
    savePreferences,
    acceptAll,
    declineAll,
    resetConsent,
    isAnalyticsEnabled,
    isMarketingEnabled,
    isFunctionalEnabled,
    defaultPreferences,
  };
}

// Analytics tracking helper - only tracks if consent is given
export function trackEvent(eventName: string, eventData?: Record<string, unknown>) {
  const stored = localStorage.getItem(COOKIE_PREFERENCES_KEY);
  if (stored) {
    try {
      const prefs = JSON.parse(stored) as CookiePreferences;
      if (prefs.analytics) {
        // Log analytics event (integrate with your analytics provider here)
        console.log('[Analytics]', eventName, eventData);
        
        // Example: Google Analytics integration
        // if (window.gtag) {
        //   window.gtag('event', eventName, eventData);
        // }
        
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}
