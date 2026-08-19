import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { CreateBankDto } from './dto/create-bank.dto';
import { UpdateBankDto } from './dto/update-bank.dto';
import { BankFilterDto } from './dto/bank-filter.dto';

@Injectable()
export class BanksService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: BankFilterDto) {
    let result = [...this.storeService.banks];

    if (filter.owner && filter.owner !== 'ALL') {
      result = result.filter((b) =>
        b.ownerName.toLowerCase().includes(filter.owner.toLowerCase()),
      );
    }

    if (filter.bankName && filter.bankName !== 'ALL') {
      result = result.filter((b) =>
        b.bankName.toLowerCase().includes(filter.bankName.toLowerCase()),
      );
    }

    if (filter.verificationStatus && filter.verificationStatus !== 'ALL') {
      result = result.filter(
        (b) => b.verificationStatus === filter.verificationStatus,
      );
    }

    if (filter.payoutStatus && filter.payoutStatus !== 'ALL') {
      result = result.filter((b) => b.payoutStatus === filter.payoutStatus);
    }

    if (filter.accountType && filter.accountType !== 'ALL') {
      result = result.filter((b) => b.accountType === filter.accountType);
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (b) =>
          b.ownerName.toLowerCase().includes(q) ||
          b.bankName.toLowerCase().includes(q) ||
          b.accountNumber.includes(q) ||
          b.ifscCode.toLowerCase().includes(q) ||
          b.city.toLowerCase().includes(q),
      );
    }

    // Sort
    const sortBy = filter.sortBy || 'ownerName';
    const sortOrder = filter.sortOrder || 'asc';

    result.sort((a, b) => {
      let valA = a[sortBy] ?? '';
      let valB = b[sortBy] ?? '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = result.length;
    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const paginatedData = result.slice((page - 1) * pageSize, page * pageSize);

    return {
      data: paginatedData,
      meta: {
        page,
        limit: pageSize,
        total,
        totalPages,
      },
    };
  }

  async getStats() {
    const banks = this.storeService.banks;
    const totalMonthlySettlement = banks.reduce(
      (acc, curr) => acc + (curr.monthlySettlementAmt || 0),
      0,
    );
    const totalDisbursedYTD = banks.reduce(
      (acc, curr) => acc + (curr.totalSettledYTD || 0),
      0,
    );
    const verifiedOwnersCount = banks.filter(
      (b) => b.verificationStatus === 'Verified',
    ).length;
    const pendingPayoutsCount = banks.filter(
      (b) => b.payoutStatus === 'On Hold (KYC Pending)',
    ).length;

    // Count total unique tankers linked
    const linkedTankersSet = new Set<string>();
    banks.forEach((b) => {
      if (Array.isArray(b.assignedTankers)) {
        b.assignedTankers.forEach((t: string) => linkedTankersSet.add(t));
      }
    });

    return {
      totalMonthlySettlement,
      totalMonthlySettlementDisplay: `₹${totalMonthlySettlement.toLocaleString('en-IN')}`,
      totalOwnersCount: banks.length,
      verifiedOwnersCount,
      pendingPayoutsCount,
      totalDisbursedYTD,
      totalDisbursedYTDDisplay: `₹${totalDisbursedYTD.toLocaleString('en-IN')}`,
      totalTankersLinked: linkedTankersSet.size,
    };
  }

  async findOne(id: string) {
    const bank = this.storeService.banks.find((b) => b.id === id);
    if (!bank) {
      throw new NotFoundException(`Bank record with ID "${id}" not found`);
    }
    return bank;
  }

  async create(dto: CreateBankDto) {
    const masked = `•••• •••• ${dto.accountNumber.slice(-4)}`;
    const newBank = {
      id: `OBNK-${Date.now().toString().slice(-4)}`,
      ...dto,
      maskedAccountNumber: masked,
      colorTheme: 'blue',
      monthlySettlementDisplay: `₹${(dto.monthlySettlementAmt || 0).toLocaleString('en-IN')}`,
      totalSettledYTD: 0,
      totalSettledYTDDisplay: '₹0',
      createdDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      pennyDropPassed: true,
    };
    this.storeService.banks.unshift(newBank);
    return newBank;
  }

  async update(id: string, dto: UpdateBankDto) {
    const index = this.storeService.banks.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new NotFoundException(`Bank record with ID "${id}" not found`);
    }

    const current = this.storeService.banks[index];
    const updated = {
      ...current,
      ...dto,
    };

    if (dto.accountNumber) {
      updated.maskedAccountNumber = `•••• •••• ${dto.accountNumber.slice(-4)}`;
    }

    if (dto.monthlySettlementAmt !== undefined) {
      updated.monthlySettlementDisplay = `₹${dto.monthlySettlementAmt.toLocaleString('en-IN')}`;
    }

    this.storeService.banks[index] = updated;
    return updated;
  }

  async remove(id: string) {
    const index = this.storeService.banks.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new NotFoundException(`Bank record with ID "${id}" not found`);
    }

    const removed = this.storeService.banks.splice(index, 1)[0];
    return { success: true, removedId: id, bank: removed };
  }

  async updateVerification(
    id: string,
    verificationStatus: string,
    payoutStatus?: string,
  ) {
    const bank = await this.findOne(id);
    bank.verificationStatus = verificationStatus;
    if (payoutStatus) {
      bank.payoutStatus = payoutStatus;
    }
    return bank;
  }

  async setPrimaryAccount(id: string) {
    const bank = await this.findOne(id);
    this.storeService.banks.forEach((b) => {
      if (b.ownerName === bank.ownerName) {
        b.isPrimaryPayoutAccount = b.id === id;
      }
    });
    return bank;
  }
}
