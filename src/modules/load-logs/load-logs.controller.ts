import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LoadLogsService } from './load-logs.service';
import { CreateLoadLogDto } from './dto/create-load-log.dto';
import { UpdateLoadLogDto } from './dto/update-load-log.dto';
import { LoadLogFilterDto } from './dto/load-log-filter.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Load Logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('load-logs')
export class LoadLogsController {
  constructor(private readonly loadLogsService: LoadLogsService) {}

  @Get()
  @ApiOperation({ summary: 'Get load logs & dispatches with search, filters, and pagination' })
  async findAll(@Query() filterDto: LoadLogFilterDto) {
    return this.loadLogsService.findAll(filterDto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get summary statistics for load logs & dispatches' })
  async getStats() {
    return this.loadLogsService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get dispatch log detail by ID' })
  async findOne(@Param('id') id: string) {
    return this.loadLogsService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER')
  @ApiOperation({ summary: 'Create a new dispatch log record' })
  async create(@Body() dto: CreateLoadLogDto) {
    return this.loadLogsService.create(dto);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER')
  @ApiOperation({ summary: 'Update an existing dispatch log record' })
  async update(@Param('id') id: string, @Body() dto: UpdateLoadLogDto) {
    return this.loadLogsService.update(id, dto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Delete a dispatch log record' })
  async remove(@Param('id') id: string) {
    return this.loadLogsService.remove(id);
  }

  @Patch(':id/status')
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'DRIVER')
  @ApiOperation({ summary: 'Update dispatch status (Completed, In Transit, Pending, Cancelled)' })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('unloadTime') unloadTime?: string,
  ) {
    return this.loadLogsService.updateStatus(id, status, unloadTime);
  }
}
