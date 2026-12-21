import type { Product, ProductCategory } from '@shared/api.interface';
import { isProductCategory } from '@shared/api.interface';
import type { product } from '@server/database/schema';

type ProductRow = typeof product.$inferSelect;

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function mapProduct(row: ProductRow): Product {
  const category: ProductCategory = isProductCategory(row.category) ? row.category : 'abstract';
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    story: row.story,
    category,
    priceCents: row.priceCents,
    compareAtCents: row.compareAtCents ?? null,
    currency: row.currency,
    imageUrl: row.imageUrl,
    dimensions: row.dimensions,
    edition: row.edition,
    craftTime: row.craftTime,
    materials: row.materials,
    badge: row.badge ?? null,
    stock: row.stock,
    featured: row.featured,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: toIso(row.createdAt),
  };
}
