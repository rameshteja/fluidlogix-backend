import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export enum LoadStatus {
  COMPLETED = 'Completed',
  IN_TRANSIT = 'In Transit',
  PENDING = 'Pending',
  CANCELLED = 'Cancelled',
}

export enum TripType {
  LOCAL = 'Local',
  NON_LOCAL = 'Non-Local',
}

export class CreateLoadLogDto {
  @ApiProperty({ example: '19 Jul 2025' })
  @IsString()
  @IsNotEmpty()
  date: string;

  @ApiProperty({ example: 'TK-001' })
  @IsString()
  @IsNotEmpty()
  vehicle: string;

  @ApiProperty({ example: 'Suresh Mohan' })
  @IsString()
  @IsNotEmpty()
  driver: string;

  @ApiPropertyOptional({ example: '+91 98451 22310' })
  @IsOptional()
  @IsString()
  driverPhone?: string;

  @ApiProperty({ example: 'ChemCorp Ltd' })
  @IsString()
  @IsNotEmpty()
  company: string;

  @ApiProperty({ example: 'Sulphuric Acid' })
  @IsString()
  @IsNotEmpty()
  material: string;

  @ApiProperty({ example: 'Chemical' })
  @IsString()
  @IsNotEmpty()
  category: string;

  @ApiProperty({ example: 18500 })
  @IsNumber()
  @Min(1)
  weightKg: number;

  @ApiProperty({ example: 'Visakhapatnam Port' })
  @IsString()
  @IsNotEmpty()
  from: string;

  @ApiProperty({ example: 'Hyderabad MIDC' })
  @IsString()
  @IsNotEmpty()
  to: string;

  @ApiProperty({ enum: TripType, example: TripType.NON_LOCAL })
  @IsEnum(TripType)
  type: TripType;

  @ApiProperty({ example: '06:30' })
  @IsString()
  @IsNotEmpty()
  loadTime: string;

  @ApiPropertyOptional({ example: '18:45' })
  @IsOptional()
  @IsString()
  unloadTime?: string;

  @ApiPropertyOptional({ enum: LoadStatus, default: LoadStatus.IN_TRANSIT })
  @IsOptional()
  @IsEnum(LoadStatus)
  status?: LoadStatus = LoadStatus.IN_TRANSIT;

  @ApiPropertyOptional({ example: 45000 })
  @IsOptional()
  @IsNumber()
  amount?: number;

  @ApiPropertyOptional({ example: 'SL-8842' })
  @IsOptional()
  @IsString()
  sealNo?: string;

  @ApiPropertyOptional({ example: 'Class 8 - Corrosive' })
  @IsOptional()
  @IsString()
  hazardClass?: string;

  @ApiPropertyOptional({ example: 'Standard chemical transport safety compliance verified' })
  @IsOptional()
  @IsString()
  notes?: string;
}
