// Mock data for the furniture store

export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string;
  subcategories: Subcategory[];
}

export interface Subcategory {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  images: string[];
  categoryId: string;
  subcategoryId: string;
  inStock: boolean;
  rating: number;
  reviews: number;
  colors?: string[];
  dimensions?: string;
  material?: string;
  featured?: boolean;
  new?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
}

export const categories: Category[] = [
  {
    id: "1",
    name: "Living Room",
    slug: "living-room",
    image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
    subcategories: [
      { id: "1-1", name: "Sofas", slug: "sofas", categoryId: "1" },
      { id: "1-2", name: "Armchairs", slug: "armchairs", categoryId: "1" },
      { id: "1-3", name: "Coffee Tables", slug: "coffee-tables", categoryId: "1" },
      { id: "1-4", name: "TV Stands", slug: "tv-stands", categoryId: "1" },
    ],
  },
  {
    id: "2",
    name: "Bedroom",
    slug: "bedroom",
    image: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?w=800&q=80",
    subcategories: [
      { id: "2-1", name: "Beds", slug: "beds", categoryId: "2" },
      { id: "2-2", name: "Wardrobes", slug: "wardrobes", categoryId: "2" },
      { id: "2-3", name: "Nightstands", slug: "nightstands", categoryId: "2" },
      { id: "2-4", name: "Dressers", slug: "dressers", categoryId: "2" },
    ],
  },
  {
    id: "3",
    name: "Dining Room",
    slug: "dining-room",
    image: "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&q=80",
    subcategories: [
      { id: "3-1", name: "Dining Tables", slug: "dining-tables", categoryId: "3" },
      { id: "3-2", name: "Dining Chairs", slug: "dining-chairs", categoryId: "3" },
      { id: "3-3", name: "Buffets", slug: "buffets", categoryId: "3" },
      { id: "3-4", name: "Bar Stools", slug: "bar-stools", categoryId: "3" },
    ],
  },
  {
    id: "4",
    name: "Office",
    slug: "office",
    image: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&q=80",
    subcategories: [
      { id: "4-1", name: "Desks", slug: "desks", categoryId: "4" },
      { id: "4-2", name: "Office Chairs", slug: "office-chairs", categoryId: "4" },
      { id: "4-3", name: "Bookcases", slug: "bookcases", categoryId: "4" },
      { id: "4-4", name: "Filing Cabinets", slug: "filing-cabinets", categoryId: "4" },
    ],
  },
  {
    id: "5",
    name: "Outdoor",
    slug: "outdoor",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80",
    subcategories: [
      { id: "5-1", name: "Patio Sets", slug: "patio-sets", categoryId: "5" },
      { id: "5-2", name: "Loungers", slug: "loungers", categoryId: "5" },
      { id: "5-3", name: "Garden Benches", slug: "garden-benches", categoryId: "5" },
    ],
  },
];

export const products: Product[] = [
  {
    id: "p1",
    name: "Milano Leather Sofa",
    slug: "milano-leather-sofa",
    description: "Luxurious Italian leather sofa with premium cushioning and solid wood frame. Perfect for modern living spaces.",
    price: 189999,
    originalPrice: 229999,
    images: [
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80",
      "https://images.unsplash.com/photo-1550581190-9c1c48d21d6c?w=800&q=80",
    ],
    categoryId: "1",
    subcategoryId: "1-1",
    inStock: true,
    rating: 4.8,
    reviews: 124,
    colors: ["Brown", "Black", "Cream"],
    dimensions: "220cm x 90cm x 85cm",
    material: "Italian Leather, Solid Oak",
    featured: true,
    new: false,
  },
  {
    id: "p2",
    name: "Nordic Armchair",
    slug: "nordic-armchair",
    description: "Scandinavian-inspired armchair with ergonomic design and sustainable materials.",
    price: 45999,
    images: [
      "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800&q=80",
    ],
    categoryId: "1",
    subcategoryId: "1-2",
    inStock: true,
    rating: 4.6,
    reviews: 89,
    colors: ["Gray", "Beige", "Navy"],
    dimensions: "75cm x 80cm x 95cm",
    material: "Linen, Birch Wood",
    featured: true,
    new: true,
  },
  {
    id: "p3",
    name: "Marble Top Coffee Table",
    slug: "marble-coffee-table",
    description: "Elegant coffee table featuring genuine Carrara marble top with brushed gold legs.",
    price: 67999,
    images: [
      "https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?w=800&q=80",
    ],
    categoryId: "1",
    subcategoryId: "1-3",
    inStock: true,
    rating: 4.9,
    reviews: 56,
    dimensions: "120cm x 60cm x 45cm",
    material: "Carrara Marble, Brass",
    featured: true,
  },
  {
    id: "p4",
    name: "King Platform Bed",
    slug: "king-platform-bed",
    description: "Modern platform bed with upholstered headboard and hidden storage compartments.",
    price: 145999,
    originalPrice: 169999,
    images: [
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80",
    ],
    categoryId: "2",
    subcategoryId: "2-1",
    inStock: true,
    rating: 4.7,
    reviews: 203,
    colors: ["Gray", "Beige", "Charcoal"],
    dimensions: "210cm x 180cm x 120cm",
    material: "Velvet, Solid Wood",
    featured: true,
  },
  {
    id: "p5",
    name: "Walnut Wardrobe",
    slug: "walnut-wardrobe",
    description: "Spacious wardrobe crafted from solid walnut with soft-close hinges and LED interior lighting.",
    price: 234999,
    images: [
      "https://images.unsplash.com/photo-1558997519-83ea9252edf8?w=800&q=80",
    ],
    categoryId: "2",
    subcategoryId: "2-2",
    inStock: true,
    rating: 4.5,
    reviews: 78,
    dimensions: "200cm x 60cm x 220cm",
    material: "Solid Walnut",
    new: true,
  },
  {
    id: "p6",
    name: "Round Dining Table",
    slug: "round-dining-table",
    description: "Contemporary round dining table with extendable leaf, seats up to 8 guests.",
    price: 129999,
    images: [
      "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=800&q=80",
    ],
    categoryId: "3",
    subcategoryId: "3-1",
    inStock: true,
    rating: 4.8,
    reviews: 167,
    dimensions: "150cm diameter x 76cm",
    material: "Oak, Steel Base",
    featured: true,
  },
  {
    id: "p7",
    name: "Velvet Dining Chair Set",
    slug: "velvet-dining-chairs",
    description: "Set of 4 luxurious velvet dining chairs with gold-finished legs.",
    price: 89999,
    originalPrice: 109999,
    images: [
      "https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?w=800&q=80",
    ],
    categoryId: "3",
    subcategoryId: "3-2",
    inStock: true,
    rating: 4.6,
    reviews: 92,
    colors: ["Emerald", "Navy", "Blush"],
    dimensions: "45cm x 55cm x 85cm (each)",
    material: "Velvet, Steel",
  },
  {
    id: "p8",
    name: "Executive Desk",
    slug: "executive-desk",
    description: "Premium executive desk with cable management and integrated wireless charging.",
    price: 167999,
    images: [
      "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=800&q=80",
    ],
    categoryId: "4",
    subcategoryId: "4-1",
    inStock: true,
    rating: 4.9,
    reviews: 134,
    dimensions: "180cm x 80cm x 75cm",
    material: "Walnut Veneer, Steel",
    featured: true,
    new: true,
  },
  {
    id: "p9",
    name: "Ergonomic Office Chair",
    slug: "ergonomic-office-chair",
    description: "Premium ergonomic chair with lumbar support, adjustable armrests, and breathable mesh.",
    price: 78999,
    images: [
      "https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=800&q=80",
    ],
    categoryId: "4",
    subcategoryId: "4-2",
    inStock: true,
    rating: 4.7,
    reviews: 256,
    colors: ["Black", "Gray"],
    dimensions: "70cm x 70cm x 115cm",
    material: "Mesh, Aluminum",
  },
  {
    id: "p10",
    name: "Outdoor Lounge Set",
    slug: "outdoor-lounge-set",
    description: "Weather-resistant 5-piece outdoor lounge set with all-weather cushions.",
    price: 199999,
    originalPrice: 249999,
    images: [
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80",
    ],
    categoryId: "5",
    subcategoryId: "5-1",
    inStock: true,
    rating: 4.5,
    reviews: 67,
    colors: ["Gray", "Beige"],
    dimensions: "Various",
    material: "Rattan, Weather-resistant Fabric",
    featured: true,
  },
  {
    id: "p11",
    name: "Minimalist Nightstand",
    slug: "minimalist-nightstand",
    description: "Sleek bedside table with drawer and open shelf, perfect for modern bedrooms.",
    price: 34999,
    images: [
      "https://images.unsplash.com/photo-1532372320572-cda25653a26d?w=800&q=80",
    ],
    categoryId: "2",
    subcategoryId: "2-3",
    inStock: true,
    rating: 4.4,
    reviews: 145,
    colors: ["White", "Oak", "Walnut"],
    dimensions: "50cm x 40cm x 55cm",
    material: "MDF, Solid Wood Legs",
  },
  {
    id: "p12",
    name: "Modular Bookcase",
    slug: "modular-bookcase",
    description: "Customizable bookcase system that adapts to your space and storage needs.",
    price: 112999,
    images: [
      "https://images.unsplash.com/photo-1594620302200-9a762244a156?w=800&q=80",
    ],
    categoryId: "4",
    subcategoryId: "4-3",
    inStock: true,
    rating: 4.6,
    reviews: 89,
    colors: ["White", "Black", "Natural Oak"],
    dimensions: "180cm x 35cm x 200cm",
    material: "Engineered Wood, Steel",
    new: true,
  },
];

// Use formatPrice from @/lib/formatters instead
