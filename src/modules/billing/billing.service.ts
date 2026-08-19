import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { PayNowDto } from './dto/pay-now.dto';
import { GenerateBillingDto } from './dto/generate-billing.dto';
import { BillingFilterDto } from './dto/billing-filter.dto';

@Injectable()
export class BillingService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: BillingFilterDto) {
    let result = [...this.storeService.billing];

    if (filter.month && filter.month !== 'ALL') {
      result = result.filter((b) => b.month === filter.month);
    }

    if (filter.status && filter.status !== 'ALL') {
      result = result.filter((b) => b.status === filter.status);
    }

    if (filter.owner) {
      result = result.filter((b) =>
        b.owner.toLowerCase().includes(filter.owner.toLowerCase()),
      );
    }

    if (filter.vehicle) {
      result = result.filter((b) =>
        b.vehicle.toLowerCase().includes(filter.vehicle.toLowerCase()),
      );
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (b) =>
          b.invoiceNo.toLowerCase().includes(q) ||
          b.vehicle.toLowerCase().includes(q) ||
          b.plateNo.toLowerCase().includes(q) ||
          b.owner.toLowerCase().includes(q),
      );
    }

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
    const billing = this.storeService.billing;
    const totalPayable = billing.reduce((acc, curr) => acc + (curr.total || 0), 0);
    const paidBills = billing.filter((b) => b.status === 'Paid');
    const billsPaidCount = paidBills.length;
    const totalBillsCount = billing.length;
    const pendingAmount = billing
      .filter((b) => b.status === 'Pending' || b.status === 'Generated')
      .reduce((acc, curr) => acc + (curr.total || 0), 0);
    const totalTrips = billing.reduce((acc, curr) => acc + (curr.trips || 0), 0);

    return {
      totalPayable,
      totalPayableDisplay: `₹${totalPayable.toLocaleString('en-IN')}`,
      billsPaidCount,
      totalBillsCount,
      billsPaidRatioDisplay: `${billsPaidCount} / ${totalBillsCount}`,
      pendingAmount,
      pendingAmountDisplay: `₹${pendingAmount.toLocaleString('en-IN')}`,
      totalTrips,
    };
  }

  async findOne(id: string) {
    const item = this.storeService.billing.find(
      (b) => b.id.toLowerCase() === id.toLowerCase() || b.invoiceNo.toLowerCase() === id.toLowerCase(),
    );

    if (!item) {
      throw new NotFoundException(`Invoice/Billing record "${id}" not found`);
    }

    return item;
  }

  async generate(dto: GenerateBillingDto) {
    const targetMonth = dto.month;
    const fleet = this.storeService.fleet;

    const newBills = fleet.map((v, index) => {
      const trips = Math.floor(Math.random() * 15) + 15;
      const weight = trips * 18000;
      const localTrips = Math.floor(trips * 0.3);
      const nonLocalTrips = trips - localTrips;
      const localAmt = localTrips * 2300;
      const nonLocalAmt = nonLocalTrips * 5800;
      const total = localAmt + nonLocalAmt;

      return {
        id: `BILL-${targetMonth.replace(/\s+/g, '-')}-${(index + 1).toString().padStart(3, '0')}`,
        vehicle: v.id,
        plateNo: v.plateNo,
        owner: v.owner,
        month: targetMonth,
        trips,
        totalWeightKg: weight,
        totalWeightDisplay: `${weight.toLocaleString('en-IN')} kg`,
        localTrips,
        nonLocalTrips,
        localAmt,
        localAmtDisplay: `₹${localAmt.toLocaleString('en-IN')}`,
        nonLocalAmt,
        nonLocalAmtDisplay: `₹${nonLocalAmt.toLocaleString('en-IN')}`,
        total,
        totalDisplay: `₹${total.toLocaleString('en-IN')}`,
        status: 'Generated',
        invoiceNo: `INV-${targetMonth.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}-${index + 1}`,
        generatedDate: new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        dueDate: '15th Next Month',
      };
    });

    this.storeService.billing.unshift(...newBills);

    return {
      message: `Generated ${newBills.length} monthly billing statements for ${targetMonth}`,
      generatedCount: newBills.length,
      bills: newBills,
    };
  }

  async payNow(dto: PayNowDto) {
    const bill = await this.findOne(dto.billingId);

    if (bill.status === 'Paid') {
      throw new BadRequestException('This invoice has already been fully paid');
    }

    bill.status = 'Paid';
    bill.paidDate = dto.paidDate;
    bill.paymentMethod = dto.paymentMethod;
    bill.transactionRef = dto.transactionRef;
    if (dto.notes) bill.notes = dto.notes;

    return {
      success: true,
      message: `Payment of ₹${dto.amount.toLocaleString('en-IN')} processed successfully for invoice ${bill.invoiceNo}`,
      bill,
    };
  }
}
