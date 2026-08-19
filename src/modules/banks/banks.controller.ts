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
import { BanksService } from './banks.service';
import { CreateBankDto } from './dto/create-bank.dto';
import { UpdateBankDto } from './dto/update-bank.dto';
import { BankFilterDto } from './dto/bank-filter.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Banks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('banks')
export class BanksController {
  constructor(private readonly banksService: BanksService) {}

  @Get()
  @ApiOperation({ summary: 'Get owner bank accounts list with filtering & pagination' })
  async findAll(@Query() filterDto: BankFilterDto) {
    return this.banksService.findAll(filterDto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get summary statistics for owner bank accounts & payouts' })
  async getStats() {
    return this.banksService.getStats();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get owner bank account detail by ID' })
  async findOne(@Param('id') id: string) {
    return this.banksService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER')
  @ApiOperation({ summary: 'Create a new owner bank account record' })
  async create(@Body() dto: CreateBankDto) {
    return this.banksService.create(dto);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER')
  @ApiOperation({ summary: 'Update an existing owner bank account record' })
  async update(@Param('id') id: string, @Body() dto: UpdateBankDto) {
    return this.banksService.update(id, dto);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN')
  @ApiOperation({ summary: 'Delete an owner bank account record' })
  async remove(@Param('id') id: string) {
    return this.banksService.remove(id);
  }

  @Patch(':id/verify')
  @Roles('SUPER_ADMIN', 'ADMIN')
  @ApiOperation({ summary: 'Update verification & payout status' })
  async updateVerification(
    @Param('id') id: string,
    @Body('verificationStatus') verificationStatus: string,
    @Body('payoutStatus') payoutStatus?: string,
  ) {
    return this.banksService.updateVerification(id, verificationStatus, payoutStatus);
  }

  @Patch(':id/primary')
  @Roles('SUPER_ADMIN', 'ADMIN', 'FLEET_OWNER')
  @ApiOperation({ summary: 'Set bank account as primary payout account' })
  async setPrimaryAccount(@Param('id') id: string) {
    return this.banksService.setPrimaryAccount(id);
  }
}
