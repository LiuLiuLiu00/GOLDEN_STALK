import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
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
  ValidateNested,
} from 'class-validator';
import type {
  CreateOrderItemInput,
  CreateOrderRequest,
  CustomerInfo,
  PayOrderRequest,
  ShippingAddress,
} from '@shared/api.interface';

export class CreateOrderItemDto implements CreateOrderItemInput {
  @IsUUID()
  productId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  quantity!: number;
}

export class CustomerDto implements CustomerInfo {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;
}

export class ShippingAddressDto implements ShippingAddress {
  @IsString()
  @MinLength(3)
  @MaxLength(180)
  line1!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  line2?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  city!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  region!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(24)
  postalCode!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  country!: string;
}

export class CreateOrderDto implements CreateOrderRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];

  @IsObject()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer!: CustomerDto;

  @IsObject()
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress!: ShippingAddressDto;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class PayOrderDto implements PayOrderRequest {
  @IsEmail()
  @MaxLength(200)
  email!: string;

  @IsString()
  @Matches(/^[0-9\s-]{12,23}$/, { message: 'Enter a valid card number' })
  cardNumber!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  cardholderName!: string;

  @IsString()
  @Matches(/^(0[1-9]|1[0-2])\/\d{2}$/, { message: 'Use MM/YY format' })
  expiry!: string;

  @IsString()
  @Matches(/^\d{3,4}$/, { message: 'Enter the 3 or 4 digit security code' })
  cvc!: string;
}

export class OrderEmailQueryDto {
  @IsEmail()
  @MaxLength(200)
  email!: string;
}
