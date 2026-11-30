export interface Product {
  id: string;
  name: string;
  category: string;
  wardrobeGroup: string;
  color: string;
  material: string;
  description: string;
  craftNote: string;
  origin: string;
  sizes: string[];
  price: number;
  originalPrice: number | null;
  discount: string;
  discountPercent?: number;
  rating: string;
  reviews: number;
  tag: 'bestseller' | 'new';
  image: string;
  images?: string[];
  stylingImage?: string;
  stock: number;
  status: 'active' | 'draft' | 'out_of_stock';
  featured?: boolean;
  embroideryType?: string;
  borderDesign?: string;
  createdAt?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  wardrobeGroup: string;
  description: string;
  image: string;
  status: 'active' | 'hidden';
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  size?: string;
  image?: string;
}

export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface AdminOrder {
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: string;
  total: number;
  items: OrderItem[];
  customer: {
    name: string;
    phone: string;
    city: string;
    address: string;
    email?: string;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
}

export interface DiscountOffer {
  id: string;
  title: string;
  code: string;
  percentage: number;
  startDate: string;
  expiryDate: string;
  productIds: string[];
  bannerText: string;
  active: boolean;
}

export interface WebsiteSettings {
  storeName: string;
  logoText: string;
  logoImage: string;
  announcementBanner: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  contactPhone: string;
  whatsappNumber: string;
  contactEmail: string;
  instagramUrl: string;
  storeDescription: string;
  currency: string;
  accentTone: 'espresso' | 'forest' | 'walnut';
}

export interface ShawlTypeInfo {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  priceRange: string;
  craftTime: string;
  origin: string;
  image: string;
  filterTerm: string;
}

export interface WardrobeCategory {
  id: string;
  label: string;
  wardrobeGroup: string;
  image: string;
}

export interface GalleryLook {
  id: string;
  noteNumber: string;
  title: string;
  caption: string;
  image: string;
  featuredProductId: string;
}

export const IMAGES = {
  // Editorial Banners & Hero
  heroDraped: '/src/assets/images/hero_draped_courtyard_1796020416460.jpg',
  shawlBannerWide: '/src/assets/images/shawl_banner_arches_1796020416784.jpg',
  shawlMacroEmbroidery: '/src/assets/images/shawl_macro_sozni_1796020417173.jpg',

  // Product Main Images (100% Unique per Product)
  shawlKashmiriBrown: '/src/assets/images/sozni_chocolate_pashmina_1796020417875.jpg',
  prodBlackEmbroideredShawl: '/src/assets/images/black_embroidered_shawl_1795679063786.jpg',
  shawlPashminaCream: '/src/assets/images/ivory_handloomed_pashmina_1796020418791.jpg',
  shawlPrintedWool: '/src/assets/images/swati_printed_merino_shawl_1796020419190.jpg',
  prodCharcoalSweater: '/src/assets/images/charcoal_merino_sweater_1795679063932.jpg',
  prodCreamCableSweater: '/src/assets/images/cream_cable_sweater_1795679187297.jpg',
  prodEspressoCardigan: '/src/assets/images/espresso_merino_cardigan_1795679065443.jpg',
  prodEspressoCoatSuit: '/src/assets/images/espresso_coat_suit_1795679067134.jpg',
  prodCamelTrenchCoat: '/src/assets/images/cream_tailored_coat_1795679067055.jpg',
  prodCashmereAccessories: '/src/assets/images/cashmere_accessories_set_1795679067719.jpg',
  prodKaniBorderShawl: '/src/assets/images/kani_border_shawl_1795679065267.jpg',
  prodAntiqueGoldSozni: '/src/assets/images/antique_gold_sozni_wrap_1795679065969.jpg',

  // Category Cards (100% Unique per Category)
  catWinterShawls: '/src/assets/images/category_winter_shawls_1795679068451.jpg',
  catSweaters: '/src/assets/images/category_sweaters_knitwear_1796020419491.jpg',
  catCardigans: '/src/assets/images/category_cardigans_1795679068768.jpg',
  catWinterSuits: '/src/assets/images/category_winter_suits_1796020419869.jpg',
  catCoatsJackets: '/src/assets/images/category_coats_jackets_1795679069405.jpg',
  catAccessories: '/src/assets/images/category_winter_accessories_1796020419272.jpg',

  // Shawl Traditions (100% Unique per Tradition)
  shawlTraditionEmbroidered: '/src/assets/images/shawl_tradition_embroidered_1795679207646.jpg',
  shawlTraditionPashmina: '/src/assets/images/shawl_tradition_pashmina_1795679207657.jpg',
  shawlTraditionPrinted: '/src/assets/images/shawl_tradition_printed_1795679209227.jpg',
  shawlTraditionKashmiri: '/src/assets/images/shawl_tradition_kashmiri_1795679259124.jpg',
  shawlTraditionPureWool: '/src/assets/images/shawl_tradition_pure_wool_1795679209297.jpg',
  shawlTraditionLuxury: '/src/assets/images/shawl_tradition_luxury_1795679209397.jpg',

  // Winter Fashion Gallery Looks (100% Unique per Look)
  galleryOutdoorWinter: '/src/assets/images/gallery_look_overcoat_drape_1796020446225.jpg',
  galleryLookKani: '/src/assets/images/gallery_look_kani_1795679187350.jpg',
  galleryLookTailored: '/src/assets/images/gallery_look_tailored_1795679166945.jpg',
};

export const PRODUCTS: Product[] = [
  {
    id: 'sozni-chocolate-shawl',
    name: 'Sozni Pashmina Shawl',
    category: 'Pashmina Shawls',
    wardrobeGroup: 'shawls',
    color: 'chocolate brown',
    material: 'pashmina wool embroidered',
    description: 'Hand-embroidered ivory floral Sozni border on pure chocolate Pashmina.',
    craftNote: 'Woven on traditional pit looms and finished with fine needlework along all four borders.',
    origin: 'Kashmir Valley Atelier',
    sizes: ['Standard (2.5m × 1.1m)', 'Heirloom Full Drape (2.8m × 1.25m)'],
    price: 28500,
    originalPrice: 35600,
    discount: '20% OFF',
    discountPercent: 20,
    rating: '4.9',
    reviews: 48,
    tag: 'bestseller',
    image: IMAGES.shawlKashmiriBrown,
    images: [IMAGES.shawlKashmiriBrown, IMAGES.shawlMacroEmbroidery, IMAGES.shawlBannerWide],
    stylingImage: IMAGES.heroDraped,
    stock: 14,
    status: 'active',
    featured: true,
    embroideryType: 'Sozni Hand Needlecraft',
    borderDesign: 'Four-Sided Floral Ivory Border',
    createdAt: '2026-10-05T10:00:00.000Z',
  },
  {
    id: 'black-embroidered-shawl',
    name: 'Black Embroidered Winter Shawl',
    category: 'Embroidered Shawls',
    wardrobeGroup: 'shawls',
    color: 'black',
    material: 'wool embroidered',
    description: 'Classic black winter wool shawl with antique ivory embroidered border.',
    craftNote: 'Brushed lightweight winter wool finished with dense Aari-inspired border embroidery.',
    origin: 'Swat Loom Collective',
    sizes: ['Standard (2.5m × 1.1m)', 'Generous Wrap (2.7m × 1.2m)'],
    price: 3000,
    originalPrice: 4000,
    discount: '25% OFF',
    discountPercent: 25,
    rating: '4.9',
    reviews: 71,
    tag: 'bestseller',
    image: IMAGES.prodBlackEmbroideredShawl,
    images: [IMAGES.prodBlackEmbroideredShawl, IMAGES.shawlTraditionEmbroidered],
    stylingImage: IMAGES.shawlTraditionEmbroidered,
    stock: 28,
    status: 'active',
    featured: true,
    embroideryType: 'Aari & Sozni Border',
    borderDesign: 'Antique Ivory Paisley Trim',
    createdAt: '2026-10-12T10:00:00.000Z',
  },
  {
    id: 'cream-pashmina-wrap',
    name: 'Ivory Hand-Loomed Pashmina',
    category: 'Pashmina Shawls',
    wardrobeGroup: 'shawls',
    color: 'cream ivory beige',
    material: 'pashmina cashmere',
    description: 'Featherlight hand-spun cream Pashmina with woven border.',
    craftNote: 'Unbleached natural ivory cashmere yarn spun on wooden charkhas for cloud-soft warmth.',
    origin: 'Ladakh & Kashmir',
    sizes: ['Standard (2.5m × 1.1m)', 'Heirloom Full Drape (2.8m × 1.25m)'],
    price: 32000,
    originalPrice: null,
    discount: 'New Arrival',
    discountPercent: 0,
    rating: '5.0',
    reviews: 31,
    tag: 'new',
    image: IMAGES.shawlPashminaCream,
    images: [IMAGES.shawlPashminaCream, IMAGES.shawlTraditionPashmina],
    stylingImage: IMAGES.shawlTraditionPashmina,
    stock: 9,
    status: 'active',
    featured: true,
    embroideryType: 'Natural Unbleached Selvedge',
    borderDesign: 'Hand-Fringed Cashmere Edge',
    createdAt: '2026-11-01T10:00:00.000Z',
  },
  {
    id: 'heritage-printed-wool',
    name: 'Swati Printed Merino Shawl',
    category: 'Printed Shawls',
    wardrobeGroup: 'shawls',
    color: 'brown black beige',
    material: 'merino wool printed',
    description: 'Heritage geometric printed wool shawl in espresso and cream.',
    craftNote: 'Fine merino base stamped with archival northern botanical and geometric motifs.',
    origin: 'Mingora, Swat',
    sizes: ['Standard (2.5m × 1.1m)'],
    price: 14800,
    originalPrice: 18500,
    discount: '20% OFF',
    discountPercent: 20,
    rating: '4.8',
    reviews: 64,
    tag: 'bestseller',
    image: IMAGES.shawlPrintedWool,
    images: [IMAGES.shawlPrintedWool, IMAGES.shawlTraditionPrinted],
    stylingImage: IMAGES.shawlTraditionPrinted,
    stock: 19,
    status: 'active',
    featured: false,
    embroideryType: 'Block-Printed Heritage Wool',
    borderDesign: 'Geometric Swati Medallion',
    createdAt: '2026-10-18T10:00:00.000Z',
  },
  {
    id: 'charcoal-merino-sweater',
    name: 'Charcoal Ribbed Wool Sweater',
    category: 'Sweaters',
    wardrobeGroup: 'sweaters',
    color: 'black charcoal',
    material: 'merino wool knit',
    description: 'Warm everyday ribbed winter sweater in deep charcoal black.',
    craftNote: 'Breathable two-ply merino knit engineered for sleek layering beneath coats and shawls.',
    origin: 'Lahore Knit Atelier',
    sizes: ['S', 'M', 'L', 'XL'],
    price: 2800,
    originalPrice: 3500,
    discount: '20% OFF',
    discountPercent: 20,
    rating: '4.8',
    reviews: 34,
    tag: 'bestseller',
    image: IMAGES.prodCharcoalSweater,
    images: [IMAGES.prodCharcoalSweater],
    stock: 32,
    status: 'active',
    featured: false,
    createdAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'cream-cable-sweater',
    name: 'Cream Merino Sweater',
    category: 'Sweaters',
    wardrobeGroup: 'sweaters',
    color: 'cream beige',
    material: 'merino wool knit',
    description: 'Chunky cable-knit cream merino wool sweater.',
    craftNote: 'Richly textured heritage cable stitch in soft oatmeal-cream merino yarn.',
    origin: 'Lahore Knit Atelier',
    sizes: ['S', 'M', 'L', 'XL'],
    price: 11500,
    originalPrice: null,
    discount: 'New Arrival',
    discountPercent: 0,
    rating: '4.9',
    reviews: 27,
    tag: 'new',
    image: IMAGES.prodCreamCableSweater,
    images: [IMAGES.prodCreamCableSweater, IMAGES.catSweaters],
    stock: 16,
    status: 'active',
    featured: false,
    createdAt: '2026-11-05T10:00:00.000Z',
  },
  {
    id: 'espresso-merino-cardigan',
    name: 'Espresso Merino Knit Cardigan',
    category: 'Cardigans',
    wardrobeGroup: 'cardigans',
    color: 'brown espresso',
    material: 'merino wool knit',
    description: 'Buttoned espresso wool cardigan with horn buttons and relaxed winter drape.',
    craftNote: 'Lofty double-knit merino cardigan designed for layering over khaddar kurtas or turtlenecks.',
    origin: 'Lahore Knit Atelier',
    sizes: ['S', 'M', 'L', 'XL'],
    price: 4500,
    originalPrice: 5500,
    discount: '18% OFF',
    discountPercent: 18,
    rating: '4.8',
    reviews: 29,
    tag: 'bestseller',
    image: IMAGES.prodEspressoCardigan,
    images: [IMAGES.prodEspressoCardigan, IMAGES.catCardigans],
    stock: 21,
    status: 'active',
    featured: false,
    createdAt: '2026-10-25T10:00:00.000Z',
  },
  {
    id: 'chocolate-wool-coat',
    name: 'Espresso Wool Coat & Suit',
    category: 'Winter Suits',
    wardrobeGroup: 'suits',
    color: 'chocolate brown ivory',
    material: 'wool khaddar',
    description: 'Tailored espresso wool coat paired with ivory winter khaddar suit.',
    craftNote: 'Structured brushed wool overcoat matched with hand-woven winter khaddar tailoring.',
    origin: 'Islamabad Tailoring House',
    sizes: ['S', 'M', 'L', 'XL'],
    price: 36500,
    originalPrice: 42000,
    discount: '15% OFF',
    discountPercent: 15,
    rating: '4.9',
    reviews: 52,
    tag: 'bestseller',
    image: IMAGES.prodEspressoCoatSuit,
    images: [IMAGES.prodEspressoCoatSuit, IMAGES.catWinterSuits],
    stylingImage: IMAGES.galleryLookTailored,
    stock: 11,
    status: 'active',
    featured: true,
    createdAt: '2026-10-28T10:00:00.000Z',
  },
  {
    id: 'camel-trench-coat',
    name: 'Cream Tailored Winter Coat',
    category: 'Coats & Jackets',
    wardrobeGroup: 'coats',
    color: 'cream beige camel',
    material: 'brushed wool',
    description: 'Double-faced cream wool winter coat tailored for crisp northern evenings.',
    craftNote: 'Structured lapel silhouette lined in breathable viscose twill for effortless layering over shawls.',
    origin: 'Islamabad Tailoring House',
    sizes: ['S', 'M', 'L', 'XL'],
    price: 24500,
    originalPrice: 29000,
    discount: '15% OFF',
    discountPercent: 15,
    rating: '4.9',
    reviews: 41,
    tag: 'new',
    image: IMAGES.prodCamelTrenchCoat,
    images: [IMAGES.prodCamelTrenchCoat, IMAGES.catCoatsJackets],
    stylingImage: IMAGES.galleryOutdoorWinter,
    stock: 13,
    status: 'active',
    featured: false,
    createdAt: '2026-11-10T10:00:00.000Z',
  },
  {
    id: 'cashmere-accessories-set',
    name: 'Cashmere Scarf & Gloves',
    category: 'Winter Accessories',
    wardrobeGroup: 'accessories',
    color: 'beige grey cream',
    material: 'cashmere wool',
    description: 'Warm cashmere scarf, knit beanie, and leather-trimmed wool gloves.',
    craftNote: 'Three-piece winter travel ensemble presented in a linen keepsake box.',
    origin: 'Karachi Leather & Knit Studio',
    sizes: ['One Size'],
    price: 9200,
    originalPrice: null,
    discount: 'New Arrival',
    discountPercent: 0,
    rating: '4.7',
    reviews: 19,
    tag: 'new',
    image: IMAGES.prodCashmereAccessories,
    images: [IMAGES.prodCashmereAccessories, IMAGES.catAccessories],
    stock: 25,
    status: 'active',
    featured: false,
    createdAt: '2026-11-12T10:00:00.000Z',
  },
  {
    id: 'kani-border-shawl',
    name: 'Kashmiri Kani Border Shawl',
    category: 'Kashmiri Shawls',
    wardrobeGroup: 'shawls',
    color: 'brown gold beige',
    material: 'kashmiri pashmina wool',
    description: 'Full-width Kashmiri Kani weave with antique gold border.',
    craftNote: 'Interlocking wooden bobbin Kani weave requiring months of coordinated loom work.',
    origin: 'Kashmir Heritage Guild',
    sizes: ['Heirloom Full Drape (2.8m × 1.25m)'],
    price: 44000,
    originalPrice: 52000,
    discount: '15% OFF',
    discountPercent: 15,
    rating: '5.0',
    reviews: 39,
    tag: 'bestseller',
    image: IMAGES.prodKaniBorderShawl,
    images: [IMAGES.prodKaniBorderShawl, IMAGES.galleryLookKani, IMAGES.shawlTraditionKashmiri],
    stylingImage: IMAGES.galleryLookKani,
    stock: 6,
    status: 'active',
    featured: true,
    embroideryType: 'Wooden Bobbin Kani Weave',
    borderDesign: 'Antique Gold Jamewar Pallu',
    createdAt: '2026-10-30T10:00:00.000Z',
  },
  {
    id: 'sozni-detail-luxury',
    name: 'Antique Gold Sozni Wrap',
    category: 'Luxury Winter Shawls',
    wardrobeGroup: 'shawls',
    color: 'chocolate brown gold',
    material: 'pashmina embroidered',
    description: 'Intricate hand-stitched Sozni needlework on deep chocolate wool.',
    craftNote: 'Collector-grade evening wrap accented with silk-cotton ivory and antique gold thread.',
    origin: 'Kashmir Valley Atelier',
    sizes: ['Heirloom Full Drape (2.8m × 1.25m)'],
    price: 38500,
    originalPrice: null,
    discount: 'Limited',
    discountPercent: 0,
    rating: '4.9',
    reviews: 22,
    tag: 'new',
    image: IMAGES.prodAntiqueGoldSozni,
    images: [IMAGES.prodAntiqueGoldSozni, IMAGES.shawlTraditionLuxury, IMAGES.shawlMacroEmbroidery],
    stylingImage: IMAGES.shawlTraditionLuxury,
    stock: 5,
    status: 'active',
    featured: true,
    embroideryType: 'Collector Sozni Silk-Thread',
    borderDesign: 'Velvet-Piped Gold Medallion',
    createdAt: '2026-11-15T10:00:00.000Z',
  },
];

export const INITIAL_CATEGORIES: CategoryItem[] = [
  {
    id: 'winter-shawls',
    name: 'Winter Shawls',
    wardrobeGroup: 'shawls',
    description: 'Hand-loomed Pashmina, Kashmiri Kani, and Sozni embroidered winter wraps.',
    image: IMAGES.catWinterShawls,
    status: 'active',
  },
  {
    id: 'sweaters',
    name: 'Sweaters',
    wardrobeGroup: 'sweaters',
    description: 'Fine merino and ribbed winter knitwear engineered for breathable warmth.',
    image: IMAGES.catSweaters,
    status: 'active',
  },
  {
    id: 'cardigans',
    name: 'Cardigans',
    wardrobeGroup: 'cardigans',
    description: 'Double-knit layering cardigans with horn buttons in espresso and cream.',
    image: IMAGES.catCardigans,
    status: 'active',
  },
  {
    id: 'winter-suits',
    name: 'Winter Suits',
    wardrobeGroup: 'suits',
    description: 'Three-piece winter khaddar and wool-blended tailored Pakistani ensembles.',
    image: IMAGES.catWinterSuits,
    status: 'active',
  },
  {
    id: 'coats-jackets',
    name: 'Coats & Jackets',
    wardrobeGroup: 'coats',
    description: 'Double-faced wool coats and structured trenches crafted for cold evenings.',
    image: IMAGES.catCoatsJackets,
    status: 'active',
  },
  {
    id: 'accessories',
    name: 'Accessories',
    wardrobeGroup: 'accessories',
    description: 'Cashmere scarves, knit beanies, and leather-trimmed winter travel sets.',
    image: IMAGES.catAccessories,
    status: 'active',
  },
];

export const INITIAL_ORDERS: AdminOrder[] = [
  {
    orderNumber: 'ZP-4821',
    status: 'Delivered',
    paymentMethod: 'Cash on Delivery',
    total: 31500,
    items: [
      { id: 'sozni-chocolate-shawl', name: 'Sozni Pashmina Shawl', price: 28500, qty: 1, size: 'Standard (2.5m × 1.1m)', image: IMAGES.shawlKashmiriBrown },
      { id: 'black-embroidered-shawl', name: 'Black Embroidered Winter Shawl', price: 3000, qty: 1, size: 'Standard (2.5m × 1.1m)', image: IMAGES.prodBlackEmbroideredShawl },
    ],
    customer: {
      name: 'Ayesha Malik',
      phone: '0300-4451920',
      email: 'ayesha.malik@example.pk',
      city: 'Lahore',
      address: 'House 14, Block K, Gulberg III, Lahore',
    },
    createdAt: '2026-09-18T11:30:00.000Z',
  },
  {
    orderNumber: 'ZP-4910',
    status: 'Delivered',
    paymentMethod: 'Cash on Delivery',
    total: 36500,
    items: [
      { id: 'chocolate-wool-coat', name: 'Espresso Wool Coat & Suit', price: 36500, qty: 1, size: 'M', image: IMAGES.prodEspressoCoatSuit },
    ],
    customer: {
      name: 'Sana Tariq',
      phone: '0321-8892014',
      email: 'sana.tariq@example.pk',
      city: 'Islamabad',
      address: 'Street 7, Sector F-7/2, Islamabad',
    },
    createdAt: '2026-10-09T14:20:00.000Z',
  },
  {
    orderNumber: 'ZP-5014',
    status: 'Shipped',
    paymentMethod: 'Cash on Delivery',
    total: 44000,
    items: [
      { id: 'kani-border-shawl', name: 'Kashmiri Kani Border Shawl', price: 44000, qty: 1, size: 'Heirloom Full Drape (2.8m × 1.25m)', image: IMAGES.prodKaniBorderShawl },
    ],
    customer: {
      name: 'Zainab Raza',
      phone: '0333-5521098',
      email: 'zainab.raza@example.pk',
      city: 'Karachi',
      address: 'Plot 22-C, Phase 6 DHA, Karachi',
    },
    createdAt: '2026-11-14T09:15:00.000Z',
  },
  {
    orderNumber: 'ZP-5102',
    status: 'Confirmed',
    paymentMethod: 'Cash on Delivery',
    total: 17600,
    items: [
      { id: 'heritage-printed-wool', name: 'Swati Printed Merino Shawl', price: 14800, qty: 1, size: 'Standard (2.5m × 1.1m)', image: IMAGES.shawlPrintedWool },
      { id: 'charcoal-merino-sweater', name: 'Charcoal Ribbed Wool Sweater', price: 2800, qty: 1, size: 'M', image: IMAGES.prodCharcoalSweater },
    ],
    customer: {
      name: 'Hira Qureshi',
      phone: '0345-7741290',
      email: 'hira.qureshi@example.pk',
      city: 'Lahore',
      address: '42-B Model Town, Lahore',
    },
    createdAt: '2026-11-21T16:45:00.000Z',
  },
  {
    orderNumber: 'ZP-5148',
    status: 'Pending',
    paymentMethod: 'Cash on Delivery',
    total: 32000,
    items: [
      { id: 'cream-pashmina-wrap', name: 'Ivory Hand-Loomed Pashmina', price: 32000, qty: 1, size: 'Standard (2.5m × 1.1m)', image: IMAGES.shawlPashminaCream },
    ],
    customer: {
      name: 'Fatima Javed',
      phone: '0301-9910234',
      email: 'fatima.javed@example.pk',
      city: 'Multan',
      address: '18-A Bosan Road, Multan',
    },
    createdAt: '2026-11-25T12:10:00.000Z',
  },
];

export const INITIAL_DISCOUNTS: DiscountOffer[] = [
  {
    id: 'winter-heirloom-20',
    title: 'Winter ’26 Heirloom Shawl Showcase',
    code: 'PASHM20',
    percentage: 20,
    startDate: '2026-10-01',
    expiryDate: '2027-02-28',
    productIds: ['sozni-chocolate-shawl', 'heritage-printed-wool', 'charcoal-merino-sweater'],
    bannerText: 'Complimentary Cash on Delivery Across Pakistan · Winter ’26 Heirloom Shawl Atelier',
    active: true,
  },
  {
    id: 'swat-black-special',
    title: 'Swat Loom Early Winter Offer',
    code: 'SWAT25',
    percentage: 25,
    startDate: '2026-10-15',
    expiryDate: '2027-01-31',
    productIds: ['black-embroidered-shawl'],
    bannerText: '25% Off Selected Hand-Embroidered Swat Wool Shawls',
    active: true,
  },
];

export const INITIAL_WEBSITE_SETTINGS: WebsiteSettings = {
  storeName: 'Zari & Pashm',
  logoText: 'Zari & Pashm',
  logoImage: '',
  announcementBanner: 'Complimentary Cash on Delivery Across Pakistan · Winter ’26 Heirloom Shawl Atelier',
  heroEyebrow: 'Winter ’26 Signature Atelier',
  heroTitle: 'Embrace Winter in Style',
  heroSubtitle:
    'Discover the Beauty of Winter Fashion — hand-loomed Kashmiri shawls, pure Pashmina weaves, and tailored Pakistani winter silhouettes.',
  contactPhone: '+92 300 1234567',
  whatsappNumber: '923001234567',
  contactEmail: 'concierge@zariandpashm.pk',
  instagramUrl: 'https://instagram.com',
  storeDescription:
    'An international Pakistani luxury winter house dedicated to hand-loomed Kashmiri shawls, pure Pashmina, and timeless winter tailoring.',
  currency: 'PKR',
  accentTone: 'espresso',
};

export const SHAWL_TYPES: ShawlTypeInfo[] = [
  {
    id: 'embroidered-shawls',
    badge: 'Embroidered Shawls',
    title: 'Hand-Embroidered Shawls',
    subtitle: 'Sozni & Aari Border Craft',
    description: 'Fine Aari and Sozni needlework framing rich chocolate and ivory grounds.',
    priceRange: 'PKR 24,500 – 48,000',
    craftTime: '10–14 Weeks',
    origin: 'Kashmir & Swat',
    image: IMAGES.shawlTraditionEmbroidered,
    filterTerm: 'embroidered',
  },
  {
    id: 'pashmina-shawls',
    badge: 'Pashmina Shawls',
    title: 'Pure Ladakhi Pashmina',
    subtitle: 'Hand-Spun Cashmere',
    description: 'Featherlight hand-spun cashmere with natural cream and beige selvedges.',
    priceRange: 'PKR 32,000 – 65,000',
    craftTime: '8–12 Weeks',
    origin: 'Ladakh & Kashmir',
    image: IMAGES.shawlTraditionPashmina,
    filterTerm: 'pashmina',
  },
  {
    id: 'printed-wool-shawls',
    badge: 'Printed & Wool Shawls',
    title: 'Printed & Merino Wool',
    subtitle: 'Swati Archival Motifs',
    description: 'Botanical heritage prints and dense Swati wool weaves for crisp evenings.',
    priceRange: 'PKR 12,800 – 22,000',
    craftTime: '3–4 Weeks',
    origin: 'Mingora, Swat',
    image: IMAGES.shawlTraditionPrinted,
    filterTerm: 'printed',
  },
  {
    id: 'kashmiri-shawls',
    badge: 'Kashmiri Shawls',
    title: 'Kashmiri Shawls',
    subtitle: 'Kani & Jamewar heirloom motifs',
    description: 'Interlocking bobbin-woven Kani borders with rich antique gold florals.',
    priceRange: 'PKR 38,000 – 68,000',
    craftTime: '16–24 Weeks',
    origin: 'Kashmir Heritage Guild',
    image: IMAGES.shawlTraditionKashmiri,
    filterTerm: 'kashmiri',
  },
  {
    id: 'pure-wool-shawls',
    badge: 'Pure Wool Shawls',
    title: 'Pure Wool Shawls',
    subtitle: 'Warm brushed merino & Swat looms',
    description: 'Dense, wind-resistant winter wool looms tailored for northern evenings.',
    priceRange: 'PKR 3,000 – 18,500',
    craftTime: '2–3 Weeks',
    origin: 'Swat Valley',
    image: IMAGES.shawlTraditionPureWool,
    filterTerm: 'wool',
  },
  {
    id: 'luxury-winter-shawls',
    badge: 'Luxury Winter Shawls',
    title: 'Luxury Winter Shawls',
    subtitle: 'Velvet-bordered & formal evening wraps',
    description: 'Limited-edition Sozni wraps designed for formal winter gatherings and heirloom gifting.',
    priceRange: 'PKR 35,000 – 75,000',
    craftTime: '14 Weeks',
    origin: 'Lahore & Kashmir Atelier',
    image: IMAGES.shawlTraditionLuxury,
    filterTerm: 'sozni',
  },
];

export const WARDROBE_CATEGORIES: WardrobeCategory[] = [
  { id: 'winter-shawls', label: 'Winter Shawls', wardrobeGroup: 'shawls', image: IMAGES.catWinterShawls },
  { id: 'sweaters', label: 'Sweaters', wardrobeGroup: 'sweaters', image: IMAGES.catSweaters },
  { id: 'cardigans', label: 'Cardigans', wardrobeGroup: 'cardigans', image: IMAGES.catCardigans },
  { id: 'winter-suits', label: 'Winter Suits', wardrobeGroup: 'suits', image: IMAGES.catWinterSuits },
  { id: 'coats-jackets', label: 'Coats & Jackets', wardrobeGroup: 'coats', image: IMAGES.catCoatsJackets },
  { id: 'accessories', label: 'Accessories', wardrobeGroup: 'accessories', image: IMAGES.catAccessories },
];

export const GALLERY_LOOKS: GalleryLook[] = [
  {
    id: 'look-1',
    noteNumber: 'Styling Note 01',
    title: 'The Over-Coat Shoulder Drape',
    caption: 'Pair chocolate Sozni wool over a cream tailored trench.',
    image: IMAGES.galleryOutdoorWinter,
    featuredProductId: 'sozni-chocolate-shawl',
  },
  {
    id: 'look-2',
    noteNumber: 'Styling Note 02',
    title: 'Heritage Kani Formal Wrap',
    caption: 'Drape full-width antique gold Kani weaves across ivory winter khaddar.',
    image: IMAGES.galleryLookKani,
    featuredProductId: 'kani-border-shawl',
  },
  {
    id: 'look-3',
    noteNumber: 'Styling Note 03',
    title: 'Layered Espresso Tailoring',
    caption: 'Balance structured espresso wool outerwear with featherlight Pashmina accents.',
    image: IMAGES.galleryLookTailored,
    featuredProductId: 'chocolate-wool-coat',
  },
];

export function formatPKR(amount: number): string {
  return 'PKR ' + Number(amount).toLocaleString('en-PK');
}

export function formatRs(amount: number): string {
  return 'Rs. ' + Number(amount).toLocaleString('en-PK');
}
