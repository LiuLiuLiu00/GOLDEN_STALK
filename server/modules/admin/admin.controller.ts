import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import type {
  AdminAnalyticsResponse,
  AdminExportSummaryResponse,
  AdminLoginResponse,
  AdminMessageListResponse,
  AdminOrderDetailResponse,
  AdminOrderListResponse,
  AdminOverviewResponse,
  AdminProfile,
  ContactMessage,
  Product,
} from '@shared/api.interface';
import { AdminService } from './admin.service';
import { AdminAuthGuard, type AdminRequest } from './admin-auth.guard';
import { extractAdminToken } from './admin-auth.util';
import { DataExportService } from './data-export.service';
import {
  AdminAnalyticsQueryDto,
  AdminLoginDto,
  AdminOrdersQueryDto,
  ShipOrderDto,
  UpdateProductDto,
} from './admin.dto';
import { AnalyticsService } from '../analytics/analytics.service';
import { ContactService } from '../contact/contact.service';
import {
  AdminMessagesQueryDto,
  UpdateContactMessageDto,
} from '../contact/contact.dto';

@Controller('api/admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly analyticsService: AnalyticsService,
    private readonly contactService: ContactService,
    private readonly dataExportService: DataExportService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: AdminLoginDto): Promise<AdminLoginResponse> {
    return this.adminService.login(dto);
  }

  @Get('me')
  @UseGuards(AdminAuthGuard)
  me(@Req() req: AdminRequest): AdminProfile {
    if (!req.adminProfile) throw new UnauthorizedException('请先登录管理后台');
    return req.adminProfile;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminAuthGuard)
  async logout(@Req() req: AdminRequest): Promise<{ success: boolean }> {
    const token = extractAdminToken(req);
    if (!token) return { success: true };
    return this.adminService.logout(token);
  }

  @Get('overview')
  @UseGuards(AdminAuthGuard)
  async overview(): Promise<AdminOverviewResponse> {
    return this.adminService.getOverview();
  }

  @Get('analytics')
  @UseGuards(AdminAuthGuard)
  async analytics(@Query() query: AdminAnalyticsQueryDto): Promise<AdminAnalyticsResponse> {
    return this.analyticsService.getAdminAnalytics(query.days ?? 28);
  }

  @Get('export/summary')
  @UseGuards(AdminAuthGuard)
  async exportSummary(): Promise<AdminExportSummaryResponse> {
    return this.dataExportService.getSummary();
  }

  @Get('export/download')
  @UseGuards(AdminAuthGuard)
  async downloadExport(@Res() res: Response): Promise<void> {
    const backup = await this.dataExportService.createBackup();
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${backup.fileName}"`);
    res.setHeader('Content-Length', String(backup.buffer.length));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Export-Tables', String(backup.tableCount));
    res.setHeader('X-Export-Rows', String(backup.totalRows));
    res.end(backup.buffer);
  }

  @Get('orders')
  @UseGuards(AdminAuthGuard)
  async listOrders(@Query() query: AdminOrdersQueryDto): Promise<AdminOrderListResponse> {
    return this.adminService.listOrders(query);
  }

  @Get('orders/:orderNumber')
  @UseGuards(AdminAuthGuard)
  async getOrder(@Param('orderNumber') orderNumber: string): Promise<AdminOrderDetailResponse> {
    return this.adminService.getOrder(orderNumber);
  }

  @Post('orders/:orderNumber/process')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminAuthGuard)
  async startProcessing(
    @Param('orderNumber') orderNumber: string,
  ): Promise<AdminOrderDetailResponse> {
    return this.adminService.startProcessing(orderNumber);
  }

  @Post('orders/:orderNumber/ship')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminAuthGuard)
  async shipOrder(
    @Param('orderNumber') orderNumber: string,
    @Body() dto: ShipOrderDto,
  ): Promise<AdminOrderDetailResponse> {
    return this.adminService.shipOrder(orderNumber, dto);
  }

  @Post('orders/:orderNumber/deliver')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminAuthGuard)
  async markDelivered(
    @Param('orderNumber') orderNumber: string,
  ): Promise<AdminOrderDetailResponse> {
    return this.adminService.markDelivered(orderNumber);
  }

  @Get('products')
  @UseGuards(AdminAuthGuard)
  async listProducts(): Promise<Product[]> {
    return this.adminService.listProducts();
  }

  @Patch('products/:id')
  @UseGuards(AdminAuthGuard)
  async updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<Product> {
    return this.adminService.updateProduct(id, dto);
  }

  @Get('messages')
  @UseGuards(AdminAuthGuard)
  async listMessages(
    @Query() query: AdminMessagesQueryDto,
  ): Promise<AdminMessageListResponse> {
    return this.contactService.listMessages(query);
  }

  @Patch('messages/:id')
  @UseGuards(AdminAuthGuard)
  async updateMessage(
    @Param('id') id: string,
    @Body() dto: UpdateContactMessageDto,
  ): Promise<ContactMessage> {
    return this.contactService.updateMessage(id, dto);
  }

  @Delete('messages/:id')
  @UseGuards(AdminAuthGuard)
  async deleteMessage(@Param('id') id: string): Promise<{ success: boolean }> {
    return this.contactService.deleteMessage(id);
  }
}
