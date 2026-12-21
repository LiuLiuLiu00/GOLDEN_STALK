import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type {
  CreateOrderResponse,
  OrderDetail,
  PayOrderResponse,
} from '@shared/api.interface';
import { OrdersService } from './orders.service';
import { CreateOrderDto, OrderEmailQueryDto, PayOrderDto } from './orders.dto';

@Controller('api/orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  async create(@Body() dto: CreateOrderDto): Promise<CreateOrderResponse> {
    return this.ordersService.createOrder(dto);
  }

  @Get(':orderNumber')
  async detail(
    @Param('orderNumber') orderNumber: string,
    @Query() query: OrderEmailQueryDto,
  ): Promise<OrderDetail> {
    return this.ordersService.getGuestOrder(orderNumber, query.email);
  }

  @Post(':orderNumber/pay')
  @HttpCode(HttpStatus.OK)
  async pay(
    @Param('orderNumber') orderNumber: string,
    @Body() dto: PayOrderDto,
  ): Promise<PayOrderResponse> {
    return this.ordersService.payOrder(orderNumber, dto);
  }
}
