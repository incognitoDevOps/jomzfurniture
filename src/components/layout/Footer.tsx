import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Facebook, Instagram, Twitter } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';

const Footer = () => {
  const { settings } = useSettings();

  return (
    <footer className="bg-foreground text-background">
      <div className="container mx-auto px-4 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div>
            {settings.logo_url ? (
              <img 
                src={settings.logo_url} 
                alt={settings.store_name || 'Morara Home Furniture'} 
                className="h-12 w-auto object-contain mb-4 brightness-0 invert"
              />
            ) : (
              <h2 className="text-2xl font-heading font-bold mb-4">
                {settings.store_name || 'Morara Home Furniture'}
              </h2>
            )}
            <p className="text-background/80 text-sm leading-relaxed mb-6">
              Crafting beautiful living spaces with premium furniture. 
              Quality you can trust, designs you'll love.
            </p>
            <div className="flex space-x-4">
              {settings.facebook_url && (
                <a href={settings.facebook_url} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                  <Facebook className="h-5 w-5" />
                </a>
              )}
              {settings.instagram_url && (
                <a href={settings.instagram_url} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                  <Instagram className="h-5 w-5" />
                </a>
              )}
              {settings.twitter_url && (
                <a href={settings.twitter_url} target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">
                  <Twitter className="h-5 w-5" />
                </a>
              )}
              {!settings.facebook_url && !settings.instagram_url && !settings.twitter_url && (
                <>
                  <a href="#" className="hover:text-primary transition-colors">
                    <Facebook className="h-5 w-5" />
                  </a>
                  <a href="#" className="hover:text-primary transition-colors">
                    <Instagram className="h-5 w-5" />
                  </a>
                  <a href="#" className="hover:text-primary transition-colors">
                    <Twitter className="h-5 w-5" />
                  </a>
                </>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/category/living-room" className="text-background/80 hover:text-primary transition-colors">Living Room</Link></li>
              <li><Link to="/category/bedroom" className="text-background/80 hover:text-primary transition-colors">Bedroom</Link></li>
              <li><Link to="/category/dining-room" className="text-background/80 hover:text-primary transition-colors">Dining Room</Link></li>
              <li><Link to="/category/office" className="text-background/80 hover:text-primary transition-colors">Office</Link></li>
              <li><Link to="/category/outdoor" className="text-background/80 hover:text-primary transition-colors">Outdoor</Link></li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Customer Service</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/track-order" className="text-background/80 hover:text-primary transition-colors">Track Order</Link></li>
              <li><Link to="/shipping-info" className="text-background/80 hover:text-primary transition-colors">Shipping Info</Link></li>
              <li><Link to="/returns" className="text-background/80 hover:text-primary transition-colors">Returns & Exchanges</Link></li>
              <li><Link to="/faqs" className="text-background/80 hover:text-primary transition-colors">FAQs</Link></li>
              <li><Link to="/contact" className="text-background/80 hover:text-primary transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-heading font-semibold text-lg mb-4">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="h-5 w-5 mt-0.5 text-primary" />
                <span className="text-background/80">
                  {settings.address || '123 Furniture Street, Westlands, Nairobi, Kenya'}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-primary" />
                <span className="text-background/80">{settings.contact_phone || '+254 700 123 456'}</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-primary" />
                <span className="text-background/80">{settings.contact_email || 'info@morarahomefurniture.co.ke'}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-background/20 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-background/60">
          <p>© {new Date().getFullYear()} {settings.store_name || 'Morara Home Furniture'}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy-policy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <Link to="/terms-of-service" className="hover:text-primary transition-colors">Terms of Service</Link>
            <Link to="/cookie-settings" className="hover:text-primary transition-colors">Cookie Settings</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
