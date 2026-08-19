import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BillingService } from './billing.service';
import { PayNowDto } from './dto/pay-now.dto';
import { GenerateBillingDto } from './dto/generate-billing.dto';
import { BillingFilterDto } from './dto/billing-filter.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get()
  @ApiOperation({ summary: 'Get monthly billing invoices with search, filters, and pagination' })
  async findAll(@Query() filterDto: BillingFilterDto) {
    return this.billingService.findAll(filterDto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get billing metrics & financial summary' })
  async getStats() {
    return this.billingService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get invoice detail by ID or Invoice number' })
  async findOne(@Param('id') id: string) {
    return this.billingService.findOne(id);
  }

  @Post('generate')
  @Roles('SUPER_ADMIN', 'ADMIN', 'COMPANY_ADMIN')
  @ApiOperation({ summary: 'Generate monthly billing statements for fleet' })
  async generate(@Body() dto: GenerateBillingDto) {
    return this.billingService.generate(dto);
  }

  @Post('pay-now')
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER', 'COMPANY_ADMIN')
  @ApiOperation({ summary: 'Process payment for monthly invoice' })
  async payNow(@Body() dto: PayNowDto) {
    return this.billingService.payNow(dto);
  }
}
