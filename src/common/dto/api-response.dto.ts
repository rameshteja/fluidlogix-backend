import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationMetaDto {
  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 10 })
  limit: number;

  @ApiProperty({ example: 45 })
  total: number;

  @ApiProperty({ example: 5 })
  totalPages: number;
}

export class ApiResponseDto<T = any> {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: 200 })
  statusCode: number;

  @ApiPropertyOptional({ example: 'Operation completed successfully' })
  message?: string;

  @ApiProperty()
  data: T;

  @ApiPropertyOptional()
  meta?: PaginationMetaDto;

  @ApiPropertyOptional()
  error?: string | string[];

  @ApiProperty({ example: '2026-08-19T14:52:00.000Z' })
  timestamp: string;
}
