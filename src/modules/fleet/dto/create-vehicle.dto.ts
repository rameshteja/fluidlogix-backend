import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export enum TankerType {
  CHEMICAL = 'Chemical Tanker',
  HAZMAT = 'Hazmat Tanker',
  WATER = 'Water Tanker',
  GENERAL = 'General Tanker',
}

export enum FleetStatus {
  ACTIVE = 'Active',
  TRANSIT = 'Transit',
  MAINTENANCE = 'Maintenance',
  IDLE = 'Idle',
}

export enum MaterialCategory {
  CHEMICAL = 'Chemical',
  HAZARDOUS = 'Hazardous',
  WASTE_WATER = 'Waste Water',
  NON_HAZARD = 'Non-Hazard',
}

export class CreateVehicleDto {
  @ApiProperty({ example: 'AP09AB1234' })
  @IsString()
  @IsNotEmpty()
  plateNo: string;

  @ApiProperty({ enum: TankerType, example: TankerType.CHEMICAL })
  @IsEnum(TankerType)
  tankerType: TankerType;

  @ApiProperty({ example: 20000 })
  @IsNumber()
  @Min(100)
  capacity: number;

  @ApiProperty({ example: 'Ravi Kumar' })
  @IsString()
  @IsNotEmpty()
  owner: string;

  @ApiProperty({ example: 'Suresh Mohan' })
  @IsString()
  @IsNotEmpty()
  driver: string;

  @ApiProperty({ example: 'ChemCorp Ltd' })
  @IsString()
  @IsNotEmpty()
  company: string;

  @ApiProperty({ enum: MaterialCategory, example: MaterialCategory.CHEMICAL })
  @IsEnum(MaterialCategory)
  material: MaterialCategory;

  @ApiPropertyOptional({ enum: FleetStatus, default: FleetStatus.ACTIVE })
  @IsOptional()
  @IsEnum(FleetStatus)
  status?: FleetStatus = FleetStatus.ACTIVE;

  @ApiPropertyOptional({ example: '2025-06-15' })
  @IsOptional()
  @IsString()
  lastServiceDate?: string;

  @ApiPropertyOptional({ example: 'Visakhapatnam Port Depot' })
  @IsOptional()
  @IsString()
  currentLocation?: string;
}
