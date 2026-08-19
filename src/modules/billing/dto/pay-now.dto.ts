import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export enum PaymentMethod {
  NEFT_RTGS = 'NEFT/RTGS',
  UPI = 'UPI',
  BANK_TRANSFER = 'Bank Transfer',
  CHEQUE = 'Cheque',
}

export class PayNowDto {
  @ApiProperty({ example: 'BILL-2025-07-001' })
  @IsString()
  @IsNotEmpty()
  billingId: string;

  @ApiProperty({ example: 134800 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.NEFT_RTGS })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiProperty({ example: 'TXN994819201' })
  @IsString()
  @IsNotEmpty()
  transactionRef: string;

  @ApiProperty({ example: '2025-07-20' })
  @IsString()
  @IsNotEmpty()
  paidDate: string;

  @ApiPropertyOptional({ example: 'Settlement processed via ESCROW bank' })
  @IsOptional()
  @IsString()
  notes?: string;
}
