import { Module } from '@nestjs/common';
import { DrugsController } from './drugs.controller.js';
import { SearchService } from './search.service.js';

@Module({
  controllers: [DrugsController],
  providers: [SearchService],
})
export class DrugsModule {}
