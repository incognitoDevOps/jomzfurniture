import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCookieConsent, CookiePreferences } from '@/hooks/useCookieConsent';
import { useToast } from '@/hooks/use-toast';
import { Cookie, BarChart3, Megaphone, Settings2, Shield } from 'lucide-react';

const CookieSettings = () => {
  const { preferences, hasConsented, savePreferences, acceptAll, declineAll, defaultPreferences } = useCookieConsent();
  const { toast } = useToast();
  
  const [localPreferences, setLocalPreferences] = useState<CookiePreferences>(
    preferences || defaultPreferences
  );

  useEffect(() => {
    if (preferences) {
      setLocalPreferences(preferences);
    }
  }, [preferences]);

  const handleToggle = (key: keyof CookiePreferences) => {
    if (key === 'essential') return; // Cannot toggle essential cookies
    setLocalPreferences(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSave = () => {
    savePreferences(localPreferences);
    toast({
      title: "Preferences saved",
      description: "Your cookie preferences have been updated.",
    });
  };

  const handleAcceptAll = () => {
    acceptAll();
    setLocalPreferences({
      essential: true,
      analytics: true,
      marketing: true,
      functional: true,
    });
    toast({
      title: "All cookies accepted",
      description: "You have accepted all cookie categories.",
    });
  };

  const handleDeclineAll = () => {
    declineAll();
    setLocalPreferences({
      essential: true,
      analytics: false,
      marketing: false,
      functional: false,
    });
    toast({
      title: "Optional cookies declined",
      description: "Only essential cookies will be used.",
    });
  };

  const cookieCategories = [
    {
      key: 'essential' as const,
      icon: Shield,
      title: 'Essential Cookies',
      description: 'These cookies are necessary for the website to function and cannot be disabled. They are usually set in response to your actions, such as setting your privacy preferences, logging in, or filling in forms.',
      required: true,
    },
    {
      key: 'functional' as const,
      icon: Settings2,
      title: 'Functional Cookies',
      description: 'These cookies enable enhanced functionality and personalization, such as remembering your preferences, language settings, and theme choices across sessions.',
      required: false,
    },
    {
      key: 'analytics' as const,
      icon: BarChart3,
      title: 'Analytics Cookies',
      description: 'These cookies help us understand how visitors interact with our website by collecting and reporting information anonymously. This helps us improve our website and services.',
      required: false,
    },
    {
      key: 'marketing' as const,
      icon: Megaphone,
      title: 'Marketing Cookies',
      description: 'These cookies are used to track visitors across websites to display relevant advertisements. They help us measure the effectiveness of our advertising campaigns.',
      required: false,
    },
  ];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <Cookie className="h-8 w-8 text-primary" />
            <h1 className="text-3xl lg:text-4xl font-heading font-bold">Cookie Settings</h1>
          </div>

          <p className="text-muted-foreground mb-8">
            We use cookies to enhance your experience on our website. You can customize your cookie 
            preferences below. For more information about how we use cookies, please read our{' '}
            <Link to="/privacy-policy" className="text-primary hover:underline">
              Privacy Policy
            </Link>.
          </p>

          {!hasConsented && (
            <div className="bg-muted/50 border border-border rounded-lg p-4 mb-8">
              <p className="text-sm text-muted-foreground">
                You haven't set your cookie preferences yet. Please configure your preferences below.
              </p>
            </div>
          )}

          <div className="space-y-4 mb-8">
            {cookieCategories.map((category) => {
              const Icon = category.icon;
              return (
                <Card key={category.key}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{category.title}</CardTitle>
                          {category.required && (
                            <span className="text-xs text-muted-foreground">Always active</span>
                          )}
                        </div>
                      </div>
                      <Switch
                        checked={localPreferences[category.key]}
                        onCheckedChange={() => handleToggle(category.key)}
                        disabled={category.required}
                        aria-label={`Toggle ${category.title}`}
                      />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      {category.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="flex gap-3">
              <Button variant="outline" onClick={handleDeclineAll}>
                Decline All
              </Button>
              <Button variant="outline" onClick={handleAcceptAll}>
                Accept All
              </Button>
            </div>
            <Button onClick={handleSave}>
              Save Preferences
            </Button>
          </div>

          <div className="mt-12 pt-8 border-t border-border">
            <h2 className="text-xl font-heading font-semibold mb-4">About Cookies</h2>
            <div className="space-y-4 text-sm text-muted-foreground">
              <p>
                Cookies are small text files that are stored on your device when you visit a website. 
                They are widely used to make websites work more efficiently and provide information to 
                website owners.
              </p>
              <p>
                We use different types of cookies for different purposes. Some cookies are essential 
                for the website to function properly, while others help us improve your experience by 
                understanding how you use our website.
              </p>
              <p>
                You can change your cookie preferences at any time by returning to this page. You can 
                also delete cookies from your browser settings, but this may affect your experience on 
                our website.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default CookieSettings;
