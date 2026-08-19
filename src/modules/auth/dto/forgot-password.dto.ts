import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: 'admin@fluidlogix.com' })
  @IsString()
  @IsNotEmpty()
  identifier: string;
}
