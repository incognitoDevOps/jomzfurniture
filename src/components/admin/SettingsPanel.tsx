import { useState, useRef, useEffect } from 'react';
import { Upload, Save, Image as ImageIcon, Palette, Layout, Plus, Trash2, GripVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSiteSettings, useUpdateMultipleSettings, uploadSiteAsset } from '@/hooks/useSettings';
import { useToast } from '@/hooks/use-toast';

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

const defaultSlides: HeroSlide[] = [
  {
    id: '1',
    tagline: 'Premium Collection 2024',
    title: 'Crafted for',
    titleHighlight: 'Modern Living',
    description: 'Discover handcrafted furniture that transforms your space.',
    image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1920&q=80',
    ctaLink: '/category/living-room',
    ctaText: 'Shop Collection',
  },
];

const SettingsPanel = () => {
  const { data: settings, isLoading } = useSiteSettings();
  const updateSettings = useUpdateMultipleSettings();
  const { toast } = useToast();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const slideImageRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  
  const [formData, setFormData] = useState({
    store_name: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    mpesa_till: '',
    free_delivery_threshold: '',
    logo_url: '',
    primary_color: '#f24e3b',
    accent_color: '#f24e3b',
    facebook_url: '',
    instagram_url: '',
    twitter_url: '',
    product_image_format: 'square',
    product_image_width: '300',
    product_image_height: '300',
  });

  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(defaultSlides);
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => {
    if (settings) {
      setFormData({
        store_name: settings.store_name || 'Morara Home Furniture',
        contact_email: settings.contact_email || '',
        contact_phone: settings.contact_phone || '',
        address: settings.address || '',
        mpesa_till: settings.mpesa_till || '',
        free_delivery_threshold: settings.free_delivery_threshold || '50000',
        logo_url: settings.logo_url || 'https://www.morarahomefurniture.co.ke/assets/images/Morara-furniture.png',
        primary_color: settings.primary_color || '#f24e3b',
        accent_color: settings.accent_color || '#f24e3b',
        facebook_url: settings.facebook_url || '',
        instagram_url: settings.instagram_url || '',
        twitter_url: settings.twitter_url || '',
        product_image_format: settings.product_image_format || 'square',
        product_image_width: settings.product_image_width || '300',
        product_image_height: settings.product_image_height || '300',
      });
      
      // Parse hero slides from JSON
      if (settings.hero_slides) {
        try {
          setHeroSlides(JSON.parse(settings.hero_slides));
        } catch {
          setHeroSlides(defaultSlides);
        }
      }
    }
  }, [settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading('logo_url');
    try {
      const url = await uploadSiteAsset(file, `logo-${Date.now()}.${file.name.split('.').pop()}`);
      setFormData({ ...formData, logo_url: url });
      toast({ title: 'Logo uploaded successfully' });
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(null);
    }
  };

  const handleSlideImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, slideId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(`slide-${slideId}`);
    try {
      const url = await uploadSiteAsset(file, `hero-slide-${slideId}-${Date.now()}.${file.name.split('.').pop()}`);
      setHeroSlides(slides => 
        slides.map(s => s.id === slideId ? { ...s, image: url } : s)
      );
      toast({ title: 'Slide image uploaded successfully' });
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(null);
    }
  };

  const addSlide = () => {
    const newSlide: HeroSlide = {
      id: Date.now().toString(),
      tagline: 'New Collection',
      title: 'Your Title',
      titleHighlight: 'Highlight',
      description: 'Enter your description here.',
      image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1920&q=80',
      ctaLink: '/category/living-room',
      ctaText: 'Shop Now',
    };
    setHeroSlides([...heroSlides, newSlide]);
  };

  const removeSlide = (id: string) => {
    if (heroSlides.length <= 1) {
      toast({ title: 'Cannot remove last slide', variant: 'destructive' });
      return;
    }
    setHeroSlides(heroSlides.filter(s => s.id !== id));
  };

  const updateSlide = (id: string, field: keyof HeroSlide, value: string) => {
    setHeroSlides(slides =>
      slides.map(s => s.id === id ? { ...s, [field]: value } : s)
    );
  };

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync({
        ...formData,
        hero_slides: JSON.stringify(heroSlides),
      });
      toast({ title: 'Settings saved successfully! Changes will reflect across the site.' });
    } catch (error: any) {
      toast({
        title: 'Error saving settings',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="images">Product Images</TabsTrigger>
          <TabsTrigger value="hero">Hero Slides</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-6">
          <div className="bg-card rounded-xl border border-border p-6">
            <h3 className="text-lg font-heading font-semibold text-foreground mb-6">
              Store Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="store_name">Store Name</Label>
                <Input
                  id="store_name"
                  value={formData.store_name}
                  onChange={(e) => setFormData({ ...formData, store_name: e.target.value })}
                  placeholder="Morara Home Furniture"
                />
              </div>
              <div>
                <Label htmlFor="contact_email">Contact Email</Label>
                <Input
                  id="contact_email"
                  type="email"
                  value={formData.contact_email}
                  onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="contact_phone">Contact Phone</Label>
                <Input
                  id="contact_phone"
                  value={formData.contact_phone}
                  onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="free_delivery">Free Delivery Threshold (KSh)</Label>
                <Input
                  id="free_delivery"
                  type="number"
                  value={formData.free_delivery_threshold}
                  onChange={(e) => setFormData({ ...formData, free_delivery_threshold: e.target.value })}
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Store Address</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="123 Furniture Street, Westlands, Nairobi, Kenya"
                />
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border p-6">
            <h3 className="text-lg font-heading font-semibold text-foreground mb-6">
              Social Media Links
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="facebook">Facebook URL</Label>
                <Input
                  id="facebook"
                  value={formData.facebook_url}
                  onChange={(e) => setFormData({ ...formData, facebook_url: e.target.value })}
                  placeholder="https://facebook.com/..."
                />
              </div>
              <div>
                <Label htmlFor="instagram">Instagram URL</Label>
                <Input
                  id="instagram"
                  value={formData.instagram_url}
                  onChange={(e) => setFormData({ ...formData, instagram_url: e.target.value })}
                  placeholder="https://instagram.com/..."
                />
              </div>
              <div>
                <Label htmlFor="twitter">Twitter URL</Label>
                <Input
                  id="twitter"
                  value={formData.twitter_url}
                  onChange={(e) => setFormData({ ...formData, twitter_url: e.target.value })}
                  placeholder="https://twitter.com/..."
                />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="appearance" className="space-y-6">
          <div className="bg-card rounded-xl border border-border p-6">
            <h3 className="text-lg font-heading font-semibold text-foreground mb-6 flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              Logo & Branding
            </h3>
            <div className="space-y-4">
              <div>
                <Label>Store Logo</Label>
                <div className="mt-2 flex items-start gap-4">
                  <div className="w-40 h-20 rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-muted overflow-hidden">
                    {formData.logo_url ? (
                      <img
                        src={formData.logo_url}
                        alt="Logo"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={uploading === 'logo_url'}
                    >
                      {uploading === 'logo_url' ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                      ) : (
                        <Upload className="mr-2 h-4 w-4" />
                      )}
                      Upload Logo
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Recommended: 400x100px, PNG or SVG
                    </p>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/svg+xml,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-xl border border-border p-6">
            <h3 className="text-lg font-heading font-semibold text-foreground mb-6 flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Color Scheme
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="primary_color">Primary Color (Brand Color)</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="primary_color"
                    type="color"
                    value={formData.primary_color}
                    onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                    className="w-14 h-10 p-1 cursor-pointer"
                  />
                  <Input
                    value={formData.primary_color}
                    onChange={(e) => setFormData({ ...formData, primary_color: e.target.value })}
                    className="flex-1"
                    placeholder="#f24e3b"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  This color will be used for buttons, links, and accents
                </p>
              </div>
              <div>
                <Label htmlFor="accent_color">Accent Color</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="accent_color"
                    type="color"
                    value={formData.accent_color}
                    onChange={(e) => setFormData({ ...formData, accent_color: e.target.value })}
                    className="w-14 h-10 p-1 cursor-pointer"
                  />
                  <Input
                    value={formData.accent_color}
                    onChange={(e) => setFormData({ ...formData, accent_color: e.target.value })}
                    className="flex-1"
                    placeholder="#f24e3b"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Used for highlights and special elements
                </p>
              </div>
            </div>
            <div className="mt-4 p-4 rounded-lg bg-muted">
              <p className="text-sm text-muted-foreground">
                <strong>Preview:</strong> The primary color will automatically update across the entire website including buttons, links, badges, and the navigation bar.
              </p>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="images" className="space-y-6">
          <div className="bg-card rounded-xl border border-border p-6">
            <h3 className="text-lg font-heading font-semibold text-foreground mb-6 flex items-center gap-2">
              <ImageIcon className="h-5 w-5" />
              Product Image Settings
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              Configure how product images are displayed across the site. These settings apply to all product cards and galleries.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label htmlFor="image_format">Image Format / Orientation</Label>
                <Select
                  value={formData.product_image_format}
                  onValueChange={(value) => setFormData({ ...formData, product_image_format: value })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select format" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="square">Square (1:1)</SelectItem>
                    <SelectItem value="portrait">Portrait (3:4)</SelectItem>
                    <SelectItem value="landscape">Landscape (4:3)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Choose between square, portrait, or landscape orientation
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="image_width">Max Image Width (px)</Label>
                  <Input
                    id="image_width"
                    type="number"
                    value={formData.product_image_width}
                    onChange={(e) => setFormData({ ...formData, product_image_width: e.target.value })}
                    className="mt-1"
                    min="100"
                    max="800"
                  />
                </div>
                <div>
                  <Label htmlFor="image_height">Max Image Height (px)</Label>
                  <Input
                    id="image_height"
                    type="number"
                    value={formData.product_image_height}
                    onChange={(e) => setFormData({ ...formData, product_image_height: e.target.value })}
                    className="mt-1"
                    min="100"
                    max="800"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 rounded-lg bg-muted">
              <p className="text-sm font-medium mb-2">Preview:</p>
              <div 
                className={`bg-background border rounded-lg overflow-hidden ${
                  formData.product_image_format === 'square' ? 'aspect-square' :
                  formData.product_image_format === 'portrait' ? 'aspect-[3/4]' : 'aspect-[4/3]'
                }`}
                style={{ maxWidth: `${formData.product_image_width}px` }}
              >
                <img
                  src="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&q=80"
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="hero" className="space-y-6">
          <div className="bg-card rounded-xl border border-border p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-heading font-semibold text-foreground flex items-center gap-2">
                <Layout className="h-5 w-5" />
                Hero Slider Slides
              </h3>
              <Button onClick={addSlide} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Slide
              </Button>
            </div>

            <div className="space-y-6">
              {heroSlides.map((slide, index) => (
                <div key={slide.id} className="border border-border rounded-lg p-4 relative">
                  <div className="absolute top-4 right-4 flex gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSlide(slide.id)}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 mb-4">
                    <GripVertical className="h-5 w-5 text-muted-foreground" />
                    <span className="font-medium">Slide {index + 1}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Label>Background Image</Label>
                      <div className="mt-2 flex items-start gap-4">
                        <div className="w-48 h-24 rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-muted overflow-hidden">
                          {slide.image ? (
                            <img
                              src={slide.image}
                              alt="Slide"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="h-8 w-8 text-muted-foreground" />
                          )}
                        </div>
                        <div className="space-y-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => slideImageRefs.current[slide.id]?.click()}
                            disabled={uploading === `slide-${slide.id}`}
                          >
                            {uploading === `slide-${slide.id}` ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                            ) : (
                              <Upload className="mr-2 h-4 w-4" />
                            )}
                            Upload
                          </Button>
                          <input
                            ref={(el) => { slideImageRefs.current[slide.id] = el; }}
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleSlideImageUpload(e, slide.id)}
                            className="hidden"
                          />
                          <p className="text-xs text-muted-foreground">1920x1080px recommended</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <Label>Tagline</Label>
                      <Input
                        value={slide.tagline}
                        onChange={(e) => updateSlide(slide.id, 'tagline', e.target.value)}
                        placeholder="Premium Collection"
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label>CTA Button Text</Label>
                      <Input
                        value={slide.ctaText}
                        onChange={(e) => updateSlide(slide.id, 'ctaText', e.target.value)}
                        placeholder="Shop Now"
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label>Main Title</Label>
                      <Input
                        value={slide.title}
                        onChange={(e) => updateSlide(slide.id, 'title', e.target.value)}
                        placeholder="Crafted for"
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label>Title Highlight (Colored)</Label>
                      <Input
                        value={slide.titleHighlight}
                        onChange={(e) => updateSlide(slide.id, 'titleHighlight', e.target.value)}
                        placeholder="Modern Living"
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label>Description</Label>
                      <Textarea
                        value={slide.description}
                        onChange={(e) => updateSlide(slide.id, 'description', e.target.value)}
                        placeholder="Discover handcrafted furniture..."
                        className="mt-1"
                        rows={2}
                      />
                    </div>

                    <div>
                      <Label>CTA Link</Label>
                      <Input
                        value={slide.ctaLink}
                        onChange={(e) => updateSlide(slide.id, 'ctaLink', e.target.value)}
                        placeholder="/category/living-room"
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="payments" className="space-y-6">
          <div className="bg-card rounded-xl border border-border p-6">
            <h3 className="text-lg font-heading font-semibold text-foreground mb-6">
              M-Pesa Settings
            </h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="mpesa_till">M-Pesa Till Number / Paybill</Label>
                <Input
                  id="mpesa_till"
                  value={formData.mpesa_till}
                  onChange={(e) => setFormData({ ...formData, mpesa_till: e.target.value })}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  The till number displayed to customers during checkout
                </p>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="mt-6 flex justify-end">
        <Button onClick={handleSave} disabled={updateSettings.isPending} size="lg">
          <Save className="mr-2 h-4 w-4" />
          {updateSettings.isPending ? 'Saving...' : 'Save All Changes'}
        </Button>
      </div>
    </div>
  );
};

export default SettingsPanel;
