import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import type { ConciergeChatResponse } from '@shared/api.interface';
import { ConciergeService } from './concierge.service';
import { ConciergeChatDto } from './concierge.dto';

@Controller('api/concierge')
export class ConciergeController {
  constructor(private readonly conciergeService: ConciergeService) {}

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  async chat(@Body() dto: ConciergeChatDto): Promise<ConciergeChatResponse> {
    return this.conciergeService.chat(dto);
  }
}
