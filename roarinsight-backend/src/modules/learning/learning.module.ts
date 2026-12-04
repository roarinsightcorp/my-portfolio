import { Module } from '@nestjs/common';
import { CloudflareMediaModule } from '../media/cloudflare-media.module';
import { LearningController } from './learning.controller';
import { LearningService } from './learning.service';

@Module({
  imports: [CloudflareMediaModule],
  controllers: [LearningController],
  providers: [LearningService],
  exports: [LearningService],
})
export class LearningModule {}
