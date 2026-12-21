import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import type {
  AnalyticsEventResponse,
  SourceSurveyResponse,
} from '@shared/api.interface';
import { AnalyticsService } from './analytics.service';
import { AnalyticsEventDto, SourceSurveyDto } from './analytics.dto';

@Controller('api/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Post('events')
  @HttpCode(HttpStatus.OK)
  async trackEvent(
    @Body() dto: AnalyticsEventDto,
    @Req() req: Request,
  ): Promise<AnalyticsEventResponse> {
    return this.analyticsService.trackEvent(dto, req);
  }

  @Post('source-survey')
  @HttpCode(HttpStatus.OK)
  async submitSurvey(@Body() dto: SourceSurveyDto): Promise<SourceSurveyResponse> {
    return this.analyticsService.submitSurvey(dto);
  }
}
