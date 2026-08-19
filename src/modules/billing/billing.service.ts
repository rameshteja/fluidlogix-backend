import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { PayNowDto } from './dto/pay-now.dto';
import { GenerateBillingDto } from './dto/generate-billing.dto';
import { BillingFilterDto } from './dto/billing-filter.dto';

function mapBillingRow(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    invoiceNo: row.invoice_no,
    vehicle: row.vehicle,
    plateNo: row.plate_no,
    owner: row.owner,
    month: row.month,
    trips: parseInt(row.trips || 0, 10),
    totalWeightKg: parseFloat(row.total_weight_kg || 0),
    totalWeightDisplay:
      row.total_weight_display ||
      `${parseFloat(row.total_weight_kg || 0).toLocaleString('en-IN')} kg`,
    localTrips: parseInt(row.local_trips || 0, 10),
    nonLocalTrips: parseInt(row.non_local_trips || 0, 10),
    localAmt: parseFloat(row.local_amt || 0),
    localAmtDisplay:
      row.local_amt_display ||
      `₹${parseFloat(row.local_amt || 0).toLocaleString('en-IN')}`,
    nonLocalAmt: parseFloat(row.non_local_amt || 0),
    nonLocalAmtDisplay:
      row.non_local_amt_display ||
      `₹${parseFloat(row.non_local_amt || 0).toLocaleString('en-IN')}`,
    total: parseFloat(row.total || 0),
    totalDisplay:
      row.total_display ||
      `₹${parseFloat(row.total || 0).toLocaleString('en-IN')}`,
    status: row.status,
    generatedDate: row.generated_date,
    dueDate: row.due_date,
    paidDate: row.paid_date,
    paymentMethod: row.payment_method,
    transactionRef: row.transaction_ref,
    createdAt: row.created_at,
  };
}

@Injectable()
export class BillingService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: BillingFilterDto) {
    const whereClauses: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (filter.month && filter.month !== 'ALL') {
      whereClauses.push(`month = $${paramIdx++}`);
      values.push(filter.month);
    }

    if (filter.status && filter.status !== 'ALL') {
      whereClauses.push(`status = $${paramIdx++}`);
      values.push(filter.status);
    }

    if (filter.owner) {
      whereClauses.push(`LOWER(owner) LIKE $${paramIdx++}`);
      values.push(`%${filter.owner.toLowerCase()}%`);
    }

    if (filter.vehicle) {
      whereClauses.push(`LOWER(vehicle) LIKE $${paramIdx++}`);
      values.push(`%${filter.vehicle.toLowerCase()}%`);
    }

    if (filter.search) {
      whereClauses.push(
        `(LOWER(invoice_no) LIKE $${paramIdx} OR LOWER(vehicle) LIKE $${paramIdx} OR LOWER(plate_no) LIKE $${paramIdx} OR LOWER(owner) LIKE $${paramIdx})`,
      );
      values.push(`%${filter.search.toLowerCase()}%`);
      paramIdx++;
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await this.storeService.query(
      `SELECT COUNT(*) FROM billing ${whereSql}`,
      values,
    );
    const total = parseInt(countRes.rows[0].count, 10);

    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const dataRes = await this.storeService.query(
      `SELECT * FROM billing ${whereSql} ORDER BY created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...values, pageSize, offset],
    );

    const paginatedData = dataRes.rows.map(mapBillingRow);
    const totalPages = Math.ceil(total / pageSize) || 1;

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
    const res = await this.storeService.query('SELECT * FROM billing');
    const billing = res.rows.map(mapBillingRow);

    const totalPayable = billing.reduce((acc: number, curr: any) => acc + (curr.total || 0), 0);
    const paidBills = billing.filter((b: any) => b.status === 'Paid');
    const billsPaidCount = paidBills.length;
    const totalBillsCount = billing.length;
    const pendingAmount = billing
      .filter((b: any) => b.status === 'Pending' || b.status === 'Generated')
      .reduce((acc: number, curr: any) => acc + (curr.total || 0), 0);
    const totalTrips = billing.reduce((acc: number, curr: any) => acc + (curr.trips || 0), 0);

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
    const res = await this.storeService.query(
      'SELECT * FROM billing WHERE LOWER(id) = LOWER($1) OR LOWER(invoice_no) = LOWER($1)',
      [id],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`Invoice/Billing record "${id}" not found`);
    }

    return mapBillingRow(res.rows[0]);
  }

  async generate(dto: GenerateBillingDto) {
    const targetMonth = dto.month;
    const fleetRes = await this.storeService.query('SELECT * FROM fleet');
    const fleet = fleetRes.rows;

    const newBills: any[] = [];
    for (let index = 0; index < fleet.length; index++) {
      const v = fleet[index];
      const trips = Math.floor(Math.random() * 15) + 15;
      const weight = trips * 18000;
      const localTrips = Math.floor(trips * 0.3);
      const nonLocalTrips = trips - localTrips;
      const localAmt = localTrips * 2300;
      const nonLocalAmt = nonLocalTrips * 5800;
      const total = localAmt + nonLocalAmt;
      const id = `BILL-${targetMonth.replace(/\s+/g, '-')}-${(index + 1).toString().padStart(3, '0')}`;
      const invoiceNo = `INV-${targetMonth.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}-${index + 1}`;
      const genDate = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const insertRes = await this.storeService.query(
        `INSERT INTO billing (
          id, invoice_no, vehicle, plate_no, owner, month, trips,
          total_weight_kg, total_weight_display, local_trips, non_local_trips,
          local_amt, local_amt_display, non_local_amt, non_local_amt_display,
          total, total_display, status, generated_date, due_date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
        ON CONFLICT (id) DO UPDATE SET
          trips = EXCLUDED.trips, total = EXCLUDED.total
        RETURNING *`,
        [
          id,
          invoiceNo,
          v.id,
          v.plate_no,
          v.owner,
          targetMonth,
          trips,
          weight,
          `${weight.toLocaleString('en-IN')} kg`,
          localTrips,
          nonLocalTrips,
          localAmt,
          `₹${localAmt.toLocaleString('en-IN')}`,
          nonLocalAmt,
          `₹${nonLocalAmt.toLocaleString('en-IN')}`,
          total,
          `₹${total.toLocaleString('en-IN')}`,
          'Generated',
          genDate,
          '15th Next Month',
        ],
      );

      newBills.push(mapBillingRow(insertRes.rows[0]));
    }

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

    const res = await this.storeService.query(
      `UPDATE billing SET
        status = 'Paid',
        paid_date = $1,
        payment_method = $2,
        transaction_ref = $3
      WHERE LOWER(id) = LOWER($4) OR LOWER(invoice_no) = LOWER($4)
      RETURNING *`,
      [dto.paidDate, dto.paymentMethod, dto.transactionRef, dto.billingId],
    );

    const updatedBill = mapBillingRow(res.rows[0]);

    return {
      success: true,
      message: `Payment of ₹${dto.amount.toLocaleString('en-IN')} processed successfully for invoice ${updatedBill.invoiceNo}`,
      bill: updatedBill,
    };
  }
}
