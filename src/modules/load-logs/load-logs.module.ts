import { Module } from '@nestjs/common';
import { LoadLogsService } from './load-logs.service';
import { LoadLogsController } from './load-logs.controller';

@Module({
  controllers: [LoadLogsController],
  providers: [LoadLogsService],
  exports: [LoadLogsService],
})
export class LoadLogsModule {}
