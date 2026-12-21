import { Controller, Get, Param, Query } from '@nestjs/common';
import type { ProductDetailResponse, ProductListResponse } from '@shared/api.interface';
import { CatalogService } from './catalog.service';
import { ProductListQueryDto } from './catalog.dto';

@Controller('api/products')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  async list(@Query() query: ProductListQueryDto): Promise<ProductListResponse> {
    return this.catalogService.list(query);
  }

  @Get(':slug')
  async detail(@Param('slug') slug: string): Promise<ProductDetailResponse> {
    return this.catalogService.detail(slug);
  }
}
