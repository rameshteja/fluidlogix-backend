import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { FleetStatus, MaterialCategory, TankerType } from './create-vehicle.dto';

export class FleetFilterDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: FleetStatus })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ enum: TankerType })
  @IsOptional()
  @IsString()
  tankerType?: string;

  @ApiPropertyOptional({ enum: MaterialCategory })
  @IsOptional()
  @IsString()
  material?: string;

  @ApiPropertyOptional({ example: 'ChemCorp Ltd' })
  @IsOptional()
  @IsString()
  company?: string;

  @ApiPropertyOptional({ example: 'Ravi Kumar' })
  @IsOptional()
  @IsString()
  owner?: string;
}
