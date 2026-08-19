import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum UserCategory {
  DRIVERS = 'Drivers',
  OWNERS = 'Owners',
  COMPANIES = 'Companies',
}

export enum UserStatus {
  ACTIVE = 'Active',
  INACTIVE = 'Inactive',
  SUSPENDED = 'Suspended',
}

export enum UserVerificationStatus {
  VERIFIED = 'Verified',
  PENDING = 'Pending',
  REJECTED = 'Rejected',
}

export class CreateUserDto {
  @ApiProperty({ example: 'Suresh Mohan' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '+91 98765 43210' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'suresh.mohan@fluidlogix.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ example: 'Password123!' })
  @IsOptional()
  @IsString()
  password?: string;

  @ApiProperty({ enum: UserCategory, example: UserCategory.DRIVERS })
  @IsEnum(UserCategory)
  category: UserCategory;

  @ApiPropertyOptional({ example: 'DL-AP-1234567' })
  @IsOptional()
  @IsString()
  licenseNo?: string;

  @ApiPropertyOptional({ example: '2028-10-15' })
  @IsOptional()
  @IsString()
  licenseExpiryDate?: string;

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

  @ApiPropertyOptional({ enum: UserVerificationStatus, default: UserVerificationStatus.VERIFIED })
  @IsOptional()
  @IsEnum(UserVerificationStatus)
  verified?: UserVerificationStatus = UserVerificationStatus.VERIFIED;

  @ApiPropertyOptional({ enum: UserStatus, default: UserStatus.ACTIVE })
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus = UserStatus.ACTIVE;

  @ApiPropertyOptional({ example: 'usr-admin' })
  @IsOptional()
  @IsString()
  createdBy?: string;

  @ApiPropertyOptional({ example: 'usr-admin' })
  @IsOptional()
  @IsString()
  updatedBy?: string;
}
