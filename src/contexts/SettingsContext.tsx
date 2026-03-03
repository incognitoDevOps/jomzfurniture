import React, { createContext, useContext, useEffect } from 'react';
import { useSiteSettings } from '@/hooks/useSettings';

interface HeroSlide {
  id: string;
  tagline: string;
  title: string;
  titleHighlight: string;
  description: string;
  image: string;
  ctaLink: string;
  ctaText: string;
}

interface SiteSettings {
  store_name: string;
  contact_email: string;
  contact_phone: string;
  mpesa_till: string;
  free_delivery_threshold: string;
  logo_url: string;
  primary_color: string;
  accent_color: string;
  hero_image: string;
  hero_title: string;
  hero_subtitle: string;
  hero_tagline: string;
  hero_slides: HeroSlide[];
  address: string;
  facebook_url: string;
  instagram_url: string;
  twitter_url: string;
  product_image_format: 'square' | 'portrait' | 'landscape';
  product_image_width: string;
  product_image_height: string;
}

interface SettingsContextType {
  settings: SiteSettings;
  isLoading: boolean;
}

const defaultHeroSlides: HeroSlide[] = [
  {
    id: '1',
    tagline: 'Premium Collection 2024',
    title: 'Crafted for',
    titleHighlight: 'Modern Living',
    description: 'Discover handcrafted furniture that transforms your space. Premium materials, timeless designs.',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1920&q=80',
    ctaLink: '/category/living-room',
    ctaText: 'Shop Collection',
  },
  {
    id: '2',
    tagline: 'New Arrivals',
    title: 'Comfort Meets',
    titleHighlight: 'Elegance',
    description: 'Experience the perfect blend of style and comfort with our latest bedroom collection.',
    image: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=1920&q=80',
    ctaLink: '/category/bedroom',
    ctaText: 'Shop Bedrooms',
  },
  {
    id: '3',
    tagline: 'Dining Excellence',
    title: 'Gather in',
    titleHighlight: 'Style',
    description: 'Create memorable dining experiences with our exquisite collection of tables and chairs.',
    image: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?w=1920&q=80',
    ctaLink: '/category/dining-room',
    ctaText: 'Shop Dining',
  },
];

const defaultSettings: SiteSettings = {
  store_name: 'Morara Home Furniture',
  contact_email: 'info@morarahomefurniture.co.ke',
  contact_phone: '+254 700 123 456',
  mpesa_till: '',
  free_delivery_threshold: '50000',
  logo_url: 'https://www.morarahomefurniture.co.ke/assets/images/Morara-furniture.png',
  primary_color: '#f24e3b',
  accent_color: '#f24e3b',
  hero_image: '',
  hero_title: '',
  hero_subtitle: '',
  hero_tagline: '',
  hero_slides: defaultHeroSlides,
  address: '123 Furniture Street, Westlands, Nairobi, Kenya',
  facebook_url: '',
  instagram_url: '',
  twitter_url: '',
  product_image_format: 'square',
  product_image_width: '300',
  product_image_height: '300',
};

const SettingsContext = createContext<SettingsContextType>({
  settings: defaultSettings,
  isLoading: true,
});

export const useSettings = () => useContext(SettingsContext);

// Helper to convert hex to HSL
const hexToHSL = (hex: string): string => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return '0 0% 0%';

  let r = parseInt(result[1], 16) / 255;
  let g = parseInt(result[2], 16) / 255;
  let b = parseInt(result[3], 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
};

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data: rawSettings, isLoading } = useSiteSettings();

  // Parse hero slides from JSON string
  const parseHeroSlides = (): HeroSlide[] => {
    if (rawSettings?.hero_slides) {
      try {
        return JSON.parse(rawSettings.hero_slides);
      } catch {
        return defaultSettings.hero_slides;
      }
    }
    return defaultSettings.hero_slides;
  };

  const settings: SiteSettings = {
    store_name: rawSettings?.store_name || defaultSettings.store_name,
    contact_email: rawSettings?.contact_email || defaultSettings.contact_email,
    contact_phone: rawSettings?.contact_phone || defaultSettings.contact_phone,
    mpesa_till: rawSettings?.mpesa_till || defaultSettings.mpesa_till,
    free_delivery_threshold: rawSettings?.free_delivery_threshold || defaultSettings.free_delivery_threshold,
    logo_url: rawSettings?.logo_url || defaultSettings.logo_url,
    primary_color: rawSettings?.primary_color || defaultSettings.primary_color,
    accent_color: rawSettings?.accent_color || defaultSettings.accent_color,
    hero_image: rawSettings?.hero_image || defaultSettings.hero_image,
    hero_title: rawSettings?.hero_title || defaultSettings.hero_title,
    hero_subtitle: rawSettings?.hero_subtitle || defaultSettings.hero_subtitle,
    hero_tagline: rawSettings?.hero_tagline || defaultSettings.hero_tagline,
    hero_slides: parseHeroSlides(),
    address: rawSettings?.address || defaultSettings.address,
    facebook_url: rawSettings?.facebook_url || defaultSettings.facebook_url,
    instagram_url: rawSettings?.instagram_url || defaultSettings.instagram_url,
    twitter_url: rawSettings?.twitter_url || defaultSettings.twitter_url,
    product_image_format: (rawSettings?.product_image_format as 'square' | 'portrait' | 'landscape') || defaultSettings.product_image_format,
    product_image_width: rawSettings?.product_image_width || defaultSettings.product_image_width,
    product_image_height: rawSettings?.product_image_height || defaultSettings.product_image_height,
  };

  // Apply dynamic CSS variables when settings change
  useEffect(() => {
    if (!isLoading && settings.primary_color) {
      const root = document.documentElement;
      const primaryHSL = hexToHSL(settings.primary_color);
      const accentHSL = hexToHSL(settings.accent_color || settings.primary_color);
      
      root.style.setProperty('--primary', primaryHSL);
      root.style.setProperty('--ring', primaryHSL);
      root.style.setProperty('--gold', accentHSL);
      root.style.setProperty('--sidebar-primary', primaryHSL);
      root.style.setProperty('--sidebar-ring', primaryHSL);
    }
  }, [isLoading, settings.primary_color, settings.accent_color]);

  return (
    <SettingsContext.Provider value={{ settings, isLoading }}>
      {children}
    </SettingsContext.Provider>
  );
};
