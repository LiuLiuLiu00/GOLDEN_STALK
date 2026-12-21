import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConciergeController } from './concierge.controller';
import { ConciergeService } from './concierge.service';

@Module({
  imports: [HttpModule],
  controllers: [ConciergeController],
  providers: [ConciergeService],
})
export class ConciergeModule {}
