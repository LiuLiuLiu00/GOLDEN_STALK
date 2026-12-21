import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type {
  AdminLoginRequest,
  ShipOrderRequest,
  UpdateProductRequest,
} from '@shared/api.interface';
import { CARRIERS, ORDER_STATUSES } from '@shared/api.interface';

export class AdminAnalyticsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn([7, 14, 28, 90, 180])
  days?: 7 | 14 | 28 | 90 | 180;
}

export class AdminLoginDto implements AdminLoginRequest {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  password!: string;
}

export class AdminOrdersQueryDto {
  @IsOptional()
  @Transform(({ obj, key, value }) => (obj[key] === '' ? undefined : value))
  @IsString()
  @IsIn(ORDER_STATUSES)
  status?: 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

  @IsOptional()
  @Transform(({ obj, key, value }) =>
    obj[key] === '' ? undefined : typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(120)
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number;
}

export class ShipOrderDto implements ShipOrderRequest {
  @IsString()
  @IsIn(CARRIERS)
  carrier!: 'DHL Express' | 'FedEx' | 'UPS' | 'EMS';

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(4)
  @MaxLength(80)
  trackingNumber!: string;
}

export class UpdateProductDto implements UpdateProductRequest {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999)
  stock?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  @Max(10000000)
  priceCents?: number;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;
}
