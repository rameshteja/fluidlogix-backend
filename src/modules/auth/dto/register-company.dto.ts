import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegisterCompanyDto {
  @ApiProperty({ example: 'ChemCorp Ltd' })
  @IsString()
  @IsNotEmpty()
  companyName: string;

  @ApiProperty({ example: 'Dr. K. S. Rao' })
  @IsString()
  @IsNotEmpty()
  contactPerson: string;

  @ApiProperty({ example: 'contact@chemcorp.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ example: 'Password123!' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiProperty({ example: '+91 040 23456789' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ example: '36ABCDE1234F1Z5' })
  @IsOptional()
  @IsString()
  gstNumber?: string;

  @ApiPropertyOptional({ example: 'https://storage.fluidlogix.com/profiles/chemcorp.jpg' })
  @IsOptional()
  @IsString()
  profileImage?: string;

  @ApiPropertyOptional({ example: 'https://storage.fluidlogix.com/docs/address_chemcorp.pdf' })
  @IsOptional()
  @IsString()
  addressProof?: string;

  @ApiPropertyOptional({ example: 'https://storage.fluidlogix.com/docs/cert_chemcorp.pdf' })
  @IsOptional()
  @IsString()
  companyRegistrationDoc?: string;
}
