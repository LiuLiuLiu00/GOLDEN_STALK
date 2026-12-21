import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { AdminAuthGuard } from '../admin/admin-auth.guard';
import { PublishDemoController } from './publish-demo.controller';
import { PublishDemoService } from './publish-demo.service';

@Module({
  imports: [AdminModule],
  controllers: [PublishDemoController],
  providers: [AdminAuthGuard, PublishDemoService],
})
export class PublishDemoModule {}
