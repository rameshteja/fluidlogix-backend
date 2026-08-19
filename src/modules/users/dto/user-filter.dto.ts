import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { UserCategory, UserStatus, UserVerificationStatus } from './create-user.dto';

export class UserFilterDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: UserCategory })
  @IsOptional()
  @IsEnum(UserCategory)
  category?: UserCategory;

  @ApiPropertyOptional({ enum: UserStatus })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ enum: UserVerificationStatus })
  @IsOptional()
  @IsString()
  verified?: string;

  @ApiPropertyOptional({ example: 'TK-001' })
  @IsOptional()
  @IsString()
  assignedVehicle?: string;

  @ApiPropertyOptional({ example: 'ChemCorp Ltd' })
  @IsOptional()
  @IsString()
  company?: string;

  @ApiPropertyOptional({ example: 'Ravi Kumar' })
  @IsOptional()
  @IsString()
  owner?: string;
}
