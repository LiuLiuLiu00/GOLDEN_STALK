import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type {
  AnalyticsEventRequest,
  SourceSurveyRequest,
} from '@shared/api.interface';
import { ANALYTICS_EVENT_TYPES, SURVEY_SOURCES } from '@shared/api.interface';

export class AnalyticsEventDto implements AnalyticsEventRequest {
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  visitorId!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(64)
  sessionId!: string;

  @IsString()
  @IsIn(ANALYTICS_EVENT_TYPES)
  eventType!:
    | 'page_view'
    | 'product_view'
    | 'add_to_cart'
    | 'begin_checkout'
    | 'order_created'
    | 'payment_completed'
    | 'product_purchased'
    | 'contact_submit'
    | 'studio_generate'
    | 'concierge_open';

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Matches(/^\/[^\s]*$/, { message: 'pagePath must start with /' })
  @MaxLength(255)
  pagePath!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  pageTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  referrer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  utmSource?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  utmMedium?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  utmCampaign?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(200)
  @Max(6000)
  viewportWidth?: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  timezone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(24)
  locale?: string;

  @IsOptional()
  @IsUUID()
  productId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  productSlug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  productName?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  valueCents?: number;

  @IsOptional()
  @IsString()
  @MaxLength(8)
  currency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  orderNumber?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, string | number | boolean>;
}

export class SourceSurveyDto implements SourceSurveyRequest {
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  visitorId!: string;

  @IsString()
  @IsIn(SURVEY_SOURCES)
  sourceKey!:
    | 'xiaohongshu'
    | 'douyin'
    | 'youtube'
    | 'email'
    | 'search'
    | 'social'
    | 'friend'
    | 'gallery'
    | 'ai'
    | 'other';

  @IsOptional()
  @IsString()
  @MaxLength(240)
  detail?: string;
}
