import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class GenerateBillingDto {
  @ApiProperty({ example: 'August 2025' })
  @IsString()
  @IsNotEmpty()
  month: string;
}
