import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { and, asc, count, desc, eq, ilike, ne, notInArray, or, type SQL } from 'drizzle-orm';
import { product } from '@server/database/schema';
import {
  PRODUCT_SORTS,
  type ProductCategory,
  type ProductDetailResponse,
  type ProductListResponse,
  type ProductSort,
} from '@shared/api.interface';
import { mapProduct } from './product.mapper';
import type { ProductListQueryDto } from './catalog.dto';

@Injectable()
export class CatalogService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  async list(query: ProductListQueryDto): Promise<ProductListResponse> {
    const conditions: SQL[] = [eq(product.isActive, true)];
    if (query.category) {
      conditions.push(eq(product.category, query.category));
    }
    if (query.q) {
      const pattern = `%${query.q}%`;
      const search = or(
        ilike(product.name, pattern),
        ilike(product.subtitle, pattern),
        ilike(product.description, pattern),
      );
      if (search) conditions.push(search);
    }
    const whereClause = and(...conditions);
    const sort: ProductSort = PRODUCT_SORTS.includes(query.sort ?? 'featured')
      ? (query.sort ?? 'featured')
      : 'featured';

    const orderBy =
      sort === 'price_asc'
        ? [asc(product.priceCents)]
        : sort === 'price_desc'
          ? [desc(product.priceCents)]
          : sort === 'newest'
            ? [desc(product.createdAt)]
            : [desc(product.featured), asc(product.sortOrder)];

    const rows = await this.db
      .select()
      .from(product)
      .where(whereClause)
      .orderBy(...orderBy)
      .limit(query.limit ?? 24);
    const [totalRow] = await this.db
      .select({ total: count() })
      .from(product)
      .where(whereClause);

    return {
      items: rows.map(mapProduct),
      total: totalRow?.total ?? 0,
    };
  }

  async detail(slug: string): Promise<ProductDetailResponse> {
    const [row] = await this.db
      .select()
      .from(product)
      .where(and(eq(product.slug, slug), eq(product.isActive, true)))
      .limit(1);
    if (!row) {
      throw new NotFoundException('This work could not be found.');
    }

    const category: ProductCategory = mapProduct(row).category;
    const relatedRows = await this.db
      .select()
      .from(product)
      .where(
        and(
          eq(product.isActive, true),
          eq(product.category, category),
          ne(product.id, row.id),
        ),
      )
      .orderBy(asc(product.sortOrder))
      .limit(3);

    let related = relatedRows;
    if (relatedRows.length < 3) {
      const excludedIds = [row.id, ...relatedRows.map((item) => item.id)];
      const extra = await this.db
        .select()
        .from(product)
        .where(and(eq(product.isActive, true), notInArray(product.id, excludedIds)))
        .orderBy(desc(product.featured), asc(product.sortOrder))
        .limit(3 - relatedRows.length);
      related = [...relatedRows, ...extra];
    }

    return {
      product: mapProduct(row),
      related: related.map(mapProduct),
    };
  }
}
