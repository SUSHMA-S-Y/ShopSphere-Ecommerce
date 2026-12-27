const CATEGORY_ICON_MAP = {
  electronics: 'Laptop',
  fashion: 'Shirt',
  mobiles: 'Smartphone',
  'home-appliances': 'Home',
  beauty: 'Sparkles',
  sports: 'Dumbbell',
  books: 'BookOpen',
  accessories: 'Watch',
}

export function normalizeProduct(item) {
  if (!item) return null

  const rawPrice = Number(item.price ?? 0)
  const rawFinal = Number(item.final_price ?? item.discount_price ?? rawPrice)
  const hasDiscount = item.discount_price !== null && item.discount_price !== undefined && rawFinal < rawPrice

  const gallery =
    Array.isArray(item.images) && item.images.length > 0
      ? item.images.map((img) => img.image).filter(Boolean)
      : item.primary_image
        ? [item.primary_image]
        : ['/images/hero-electronics.jpg']

  const primaryImage = item.primary_image || gallery[0] || '/images/hero-electronics.jpg'
  const stockCount = typeof item.stock_quantity === 'number' ? item.stock_quantity : 0
  const inStock = Boolean(item.is_in_stock ?? (item.is_available !== false && stockCount > 0))
  const discountPct =
    typeof item.discount_percentage === 'number'
      ? item.discount_percentage
      : hasDiscount
        ? Math.round(((rawPrice - rawFinal) / rawPrice) * 100)
        : 0

  let badge = ''
  let badgeTone = 'slate'
  if (!inStock) {
    badge = 'Out of Stock'
    badgeTone = 'slate'
  } else if (discountPct >= 20) {
    badge = `${discountPct}% Off`
    badgeTone = 'rose'
  } else if (item.is_featured) {
    badge = 'Featured'
    badgeTone = 'blue'
  }

  return {
    id: String(item.id),
    apiId: item.id,
    slug: item.slug,
    sku: item.sku,
    name: item.name,
    brand: item.brand || 'ShopSphere',
    category: item.category,
    categoryLabel: item.category_name || item.category,
    price: rawFinal,
    originalPrice: hasDiscount ? rawPrice : null,
    discountPercentage: discountPct,
    rating: Number(item.average_rating ?? 0),
    reviewCount: Number(item.review_count ?? 0),
    image: primaryImage,
    images: gallery,
    badge,
    badgeTone,
    isFeatured: Boolean(item.is_featured),
    isAvailable: item.is_available !== false,
    inStock,
    stockCount,
    delivery: inStock
      ? rawFinal >= 49
        ? 'Free Express Delivery'
        : 'Express delivery available'
      : 'Restocking soon',
    description: item.description || '',
    specifications: item.specifications || {},
    variants: [],
    createdAt: item.created_at ? String(item.created_at).slice(0, 10) : '',
  }
}

export function normalizeCategory(item) {
  if (!item) return null
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    tagline: item.description || '',
    itemCount: `${item.product_count ?? 0} product${item.product_count === 1 ? '' : 's'}`,
    productCount: Number(item.product_count ?? 0),
    icon: CATEGORY_ICON_MAP[item.slug] || 'Laptop',
    image: item.image || null,
    tileBg: 'bg-slate-100',
    subcategories: [],
  }
}

export function normalizeCartItem(item) {
  return {
    id: item.id,
    product: normalizeProduct(item.product),
    quantity: Number(item.quantity ?? 1),
    lineTotal: Number(item.line_total ?? 0),
    variant: item.product?.brand || '',
  }
}

export function normalizeWishlistItem(item) {
  return {
    id: item.id,
    product: normalizeProduct(item.product),
    createdAt: item.created_at,
  }
}
