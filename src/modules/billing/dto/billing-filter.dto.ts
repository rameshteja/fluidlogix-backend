import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class BillingFilterDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'July 2025' })
  @IsOptional()
  @IsString()
  month?: string;

  @ApiPropertyOptional({ example: 'Paid' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'Ravi Kumar' })
  @IsOptional()
  @IsString()
  owner?: string;

  @ApiPropertyOptional({ example: 'TK-001' })
  @IsOptional()
  @IsString()
  vehicle?: string;
}
