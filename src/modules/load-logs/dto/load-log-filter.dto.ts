import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class LoadLogFilterDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'Chemical' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'In Transit' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'Non-Local' })
  @IsOptional()
  @IsString()
  type?: string;

  @ApiPropertyOptional({ example: 'TK-001' })
  @IsOptional()
  @IsString()
  vehicle?: string;

  @ApiPropertyOptional({ example: 'ChemCorp Ltd' })
  @IsOptional()
  @IsString()
  company?: string;

  @ApiPropertyOptional({ example: 'Ravi Kumar' })
  @IsOptional()
  @IsString()
  owner?: string;
}
