import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import type {
  ContactMessageRequest,
  UpdateContactMessageRequest,
} from '@shared/api.interface';
import { CONTACT_TOPICS, MESSAGE_STATUSES } from '@shared/api.interface';

export class CreateContactMessageDto implements ContactMessageRequest {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @IsIn(CONTACT_TOPICS)
  topic!: 'general' | 'commission' | 'order' | 'press' | 'other';

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  message!: string;

  @IsOptional()
  @IsString()
  @Matches(/^\/[^\s]*$/, { message: 'pagePath must start with /' })
  @MaxLength(255)
  pagePath?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  visitorId?: string;
}

export class AdminMessagesQueryDto {
  @IsOptional()
  @Transform(({ obj, key, value }) => (obj[key] === '' ? undefined : value))
  @IsString()
  @IsIn(MESSAGE_STATUSES)
  status?: 'new' | 'read' | 'replied' | 'archived';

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

export class UpdateContactMessageDto implements UpdateContactMessageRequest {
  @IsOptional()
  @IsString()
  @IsIn(MESSAGE_STATUSES)
  status?: 'new' | 'read' | 'replied' | 'archived';

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(1000)
  adminNote?: string;
}
