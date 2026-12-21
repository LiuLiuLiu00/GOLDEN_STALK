import { Body, Controller, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { ContactMessageResponse } from '@shared/api.interface';
import { ContactService } from './contact.service';
import { CreateContactMessageDto } from './contact.dto';

@Controller('api/contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async submit(
    @Body() dto: CreateContactMessageDto,
    @Req() req: Request,
  ): Promise<ContactMessageResponse> {
    return this.contactService.submitMessage(dto, req);
  }
}
