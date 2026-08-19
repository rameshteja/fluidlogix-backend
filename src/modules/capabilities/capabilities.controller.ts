import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CapabilitiesService } from './capabilities.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Capabilities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('capabilities')
export class CapabilitiesController {
  constructor(private readonly capabilitiesService: CapabilitiesService) {}

  @Get('roles')
  @ApiOperation({ summary: 'Get all configured system roles' })
  async getRoles() {
    return this.capabilitiesService.getRoles();
  }

  @Get('matrix')
  @ApiOperation({ summary: 'Get complete resource capability matrix' })
  async getMatrix() {
    return this.capabilitiesService.getMatrix();
  }

  @Get('users')
  @ApiOperation({ summary: 'Get users and their assigned role capabilities' })
  async getRoleUsers() {
    return this.capabilitiesService.getRoleUsers();
  }

  @Get('roles/:id')
  @ApiOperation({ summary: 'Get role definition by ID' })
  async findRoleById(@Param('id') id: string) {
    return this.capabilitiesService.findRoleById(id);
  }

  @Post('roles')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Create a new custom system role' })
  async createRole(
    @Body() dto: { name: string; code: string; description: string; permissions?: any },
  ) {
    return this.capabilitiesService.createRole(dto);
  }

  @Put('roles/:id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Update role permissions matrix' })
  async updateRole(
    @Param('id') id: string,
    @Body() dto: { name?: string; description?: string; permissions?: any },
  ) {
    return this.capabilitiesService.updateRole(id, dto);
  }

  @Delete('roles/:id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Delete custom role' })
  async removeRole(@Param('id') id: string) {
    return this.capabilitiesService.removeRole(id);
  }
}
