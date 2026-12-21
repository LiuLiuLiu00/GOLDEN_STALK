import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PRODUCT_CATEGORIES, PRODUCT_SORTS } from '@shared/api.interface';

export class ProductListQueryDto {
  @IsOptional()
  @Transform(({ obj, key, value }) => (obj[key] === '' ? undefined : value))
  @IsString()
  @IsIn(PRODUCT_CATEGORIES)
  category?: 'birds' | 'flora' | 'animals' | 'landscape' | 'abstract';

  @IsOptional()
  @Transform(({ obj, key, value }) => (obj[key] === '' ? undefined : value))
  @IsString()
  @IsIn(PRODUCT_SORTS)
  sort?: 'featured' | 'price_asc' | 'price_desc' | 'newest';

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(80)
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
