import { PartialType } from '@nestjs/swagger';
import { CreateLoadLogDto } from './create-load-log.dto';

export class UpdateLoadLogDto extends PartialType(CreateLoadLogDto) {}
