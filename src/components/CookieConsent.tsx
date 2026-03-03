import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { X, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCookieConsent } from '@/hooks/useCookieConsent';

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const { hasConsented, acceptAll, declineAll } = useCookieConsent();

  useEffect(() => {
    if (!hasConsented) {
      // Small delay to avoid layout shift on initial load
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
  }, [hasConsented]);

  const handleAccept = () => {
    acceptAll();
    setIsVisible(false);
  };

  const handleDecline = () => {
    declineAll();
    setIsVisible(false);
  };

  const handleClose = () => {
    declineAll(); // Default to declining if dismissed
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="fixed bottom-0 left-0 right-0 z-50 p-4 md:p-6"
        >
          <div className="container mx-auto">
            <div className="relative bg-card border border-border rounded-lg shadow-lg p-4 md:p-6 max-w-4xl mx-auto">
              <button
                onClick={handleClose}
                className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Close cookie banner"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex flex-col md:flex-row md:items-center gap-4 pr-8">
                <div className="flex-1">
                  <h3 className="font-heading font-semibold text-foreground mb-2">
                    🍪 We value your privacy
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    We use cookies to enhance your browsing experience, analyze traffic, and personalize content. 
                    You can customize your preferences or accept all cookies.{' '}
                    <Link to="/privacy-policy" className="text-primary hover:underline">
                      Privacy Policy
                    </Link>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDecline}
                    className="text-sm"
                  >
                    Decline
                  </Button>
                  <Link to="/cookie-settings">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-sm w-full"
                    >
                      <Settings className="h-4 w-4 mr-1" />
                      Customize
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    onClick={handleAccept}
                    className="text-sm"
                  >
                    Accept All
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
