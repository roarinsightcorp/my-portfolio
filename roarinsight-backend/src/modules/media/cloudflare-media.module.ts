import { Module } from '@nestjs/common';
import { CloudflareStreamService } from './cloudflare-stream.service';
import { R2StorageService } from './r2-storage.service';

@Module({
  providers: [CloudflareStreamService, R2StorageService],
  exports: [CloudflareStreamService, R2StorageService],
})
export class CloudflareMediaModule {}
