import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdminAuthGuard } from '../admin/admin-auth.guard';
import { StartPublishDemoDto } from './publish-demo.dto';
import { PublishDemoService, type PublishDemoStatus } from './publish-demo.service';

@Controller('api/admin/publish-demo')
@UseGuards(AdminAuthGuard)
export class PublishDemoController {
  constructor(private readonly publishDemoService: PublishDemoService) {}

  @Get('status')
  status(): PublishDemoStatus {
    return this.publishDemoService.getStatus();
  }

  @Post('start')
  @HttpCode(HttpStatus.OK)
  start(@Body() dto: StartPublishDemoDto): Promise<PublishDemoStatus> {
    return this.publishDemoService.start(dto);
  }

  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  confirm(): PublishDemoStatus {
    return this.publishDemoService.confirm();
  }
}
