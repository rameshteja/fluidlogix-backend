import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateBankDto {
  @ApiProperty({ example: 'Ravi Kumar' })
  @IsString()
  @IsNotEmpty()
  ownerName: string;

  @ApiProperty({ example: '+91 98451 22310' })
  @IsString()
  @IsNotEmpty()
  ownerPhone: string;

  @ApiProperty({ example: 'ABCDE1234F' })
  @IsString()
  @IsNotEmpty()
  panNumber: string;

  @ApiProperty({ example: ['TK-001', 'TK-008'] })
  @IsArray()
  assignedTankers: string[];

  @ApiProperty({ example: 'HDFC Bank' })
  @IsString()
  @IsNotEmpty()
  bankName: string;

  @ApiProperty({ example: 'Ravi Kumar Transport & Logistics' })
  @IsString()
  @IsNotEmpty()
  accountHolder: string;

  @ApiProperty({ example: '50200084920194' })
  @IsString()
  @IsNotEmpty()
  accountNumber: string;

  @ApiProperty({ example: 'Transporter Escrow' })
  @IsString()
  @IsNotEmpty()
  accountType: string;

  @ApiProperty({ example: 'HDFC0001234' })
  @IsString()
  @IsNotEmpty()
  ifscCode: string;

  @ApiProperty({ example: 'Visakhapatnam Port Branch' })
  @IsString()
  @IsNotEmpty()
  branchName: string;

  @ApiProperty({ example: 'Visakhapatnam' })
  @IsString()
  @IsNotEmpty()
  city: string;

  @ApiProperty({ example: 'Andhra Pradesh' })
  @IsString()
  @IsNotEmpty()
  state: string;

  @ApiPropertyOptional({ example: 'ravikumar.fleet@okhdfcbank' })
  @IsOptional()
  @IsString()
  upiId?: string;

  @ApiPropertyOptional({ example: 'Verified', default: 'Verified' })
  @IsOptional()
  @IsString()
  verificationStatus?: string = 'Verified';

  @ApiPropertyOptional({ example: 'Ready for Payout', default: 'Ready for Payout' })
  @IsOptional()
  @IsString()
  payoutStatus?: string = 'Ready for Payout';

  @ApiPropertyOptional({ example: true, default: false })
  @IsOptional()
  @IsBoolean()
  isPrimaryPayoutAccount?: boolean = false;

  @ApiPropertyOptional({ example: 277400 })
  @IsOptional()
  @IsNumber()
  monthlySettlementAmt?: number = 0;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  tdsDeclarationSubmitted?: boolean = true;

  @ApiPropertyOptional({ example: 'Primary payout escrow' })
  @IsOptional()
  @IsString()
  notes?: string;
}
