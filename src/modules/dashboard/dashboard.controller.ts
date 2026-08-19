import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get main dashboard KPI summary cards' })
  async getStats() {
    return this.dashboardService.getStats();
  }

  @Get('revenue-trend')
  @ApiOperation({ summary: 'Get monthly revenue trend chart dataset' })
  async getRevenueTrend() {
    return this.dashboardService.getRevenueTrend();
  }

  @Get('material-distribution')
  @ApiOperation({ summary: 'Get material category distribution breakdown' })
  async getMaterialDistribution() {
    return this.dashboardService.getMaterialDistribution();
  }

  @Get('recent-load-logs')
  @ApiOperation({ summary: 'Get top 5 recent load log dispatches' })
  async getRecentLoadLogs() {
    return this.dashboardService.getRecentLoadLogs();
  }
}
