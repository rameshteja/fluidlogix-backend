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
import { FleetService } from './fleet.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { FleetFilterDto } from './dto/fleet-filter.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Fleet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('fleet')
export class FleetController {
  constructor(private readonly fleetService: FleetService) {}

  @Get()
  @ApiOperation({ summary: 'Get all fleet vehicles with filters, search, and status counts' })
  async findAll(@Query() filterDto: FleetFilterDto) {
    return this.fleetService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vehicle detail by ID or Plate number' })
  async findOne(@Param('id') id: string) {
    return this.fleetService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'FLEET_OWNER')
  @ApiOperation({ summary: 'Register a new vehicle in fleet' })
  async create(@Body() dto: CreateVehicleDto) {
    return this.fleetService.create(dto);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER', 'FLEET_OWNER')
  @ApiOperation({ summary: 'Update an existing vehicle details' })
  async update(@Param('id') id: string, @Body() dto: UpdateVehicleDto) {
    return this.fleetService.update(id, dto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'De-register/Remove vehicle from fleet' })
  async remove(@Param('id') id: string) {
    return this.fleetService.remove(id);
  }

  @Patch(':id/status')
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_MANAGER')
  @ApiOperation({ summary: 'Update vehicle status (Active, Maintenance, Transit, Idle)' })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.fleetService.updateStatus(id, status);
  }
}
