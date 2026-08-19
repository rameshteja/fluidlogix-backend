import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

export class BankFilterDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'Ravi Kumar' })
  @IsOptional()
  @IsString()
  owner?: string;

  @ApiPropertyOptional({ example: 'HDFC Bank' })
  @IsOptional()
  @IsString()
  bankName?: string;

  @ApiPropertyOptional({ example: 'Verified' })
  @IsOptional()
  @IsString()
  verificationStatus?: string;

  @ApiPropertyOptional({ example: 'Ready for Payout' })
  @IsOptional()
  @IsString()
  payoutStatus?: string;

  @ApiPropertyOptional({ example: 'Transporter Escrow' })
  @IsOptional()
  @IsString()
  accountType?: string;
}
