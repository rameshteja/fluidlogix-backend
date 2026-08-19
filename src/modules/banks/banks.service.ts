import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { CreateBankDto } from './dto/create-bank.dto';
import { UpdateBankDto } from './dto/update-bank.dto';
import { BankFilterDto } from './dto/bank-filter.dto';

function mapBankRow(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone,
    panNumber: row.pan_number,
    assignedTankers: row.assigned_tankers || [],
    bankName: row.bank_name,
    accountHolder: row.account_holder,
    accountNumber: row.account_number,
    maskedAccountNumber: row.masked_account_number,
    accountType: row.account_type,
    ifscCode: row.ifsc_code,
    branchName: row.branch_name,
    city: row.city,
    state: row.state,
    upiId: row.upi_id,
    verificationStatus: row.verification_status,
    payoutStatus: row.payout_status,
    isPrimaryPayoutAccount: row.is_primary_payout_account,
    monthlySettlementAmt: parseFloat(row.monthly_settlement_amt || 0),
    monthlySettlementDisplay:
      row.monthly_settlement_display ||
      `₹${parseFloat(row.monthly_settlement_amt || 0).toLocaleString('en-IN')}`,
    totalSettledYTD: parseFloat(row.total_settled_ytd || 0),
    totalSettledYTDDisplay:
      row.total_settled_ytd_display ||
      `₹${parseFloat(row.total_settled_ytd || 0).toLocaleString('en-IN')}`,
    tdsDeclarationSubmitted: row.tds_declaration_submitted,
    createdDate: row.created_date,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

@Injectable()
export class BanksService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: BankFilterDto) {
    const whereClauses: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (filter.owner && filter.owner !== 'ALL') {
      whereClauses.push(`LOWER(owner_name) LIKE $${paramIdx++}`);
      values.push(`%${filter.owner.toLowerCase()}%`);
    }

    if (filter.bankName && filter.bankName !== 'ALL') {
      whereClauses.push(`LOWER(bank_name) LIKE $${paramIdx++}`);
      values.push(`%${filter.bankName.toLowerCase()}%`);
    }

    if (filter.verificationStatus && filter.verificationStatus !== 'ALL') {
      whereClauses.push(`verification_status = $${paramIdx++}`);
      values.push(filter.verificationStatus);
    }

    if (filter.payoutStatus && filter.payoutStatus !== 'ALL') {
      whereClauses.push(`payout_status = $${paramIdx++}`);
      values.push(filter.payoutStatus);
    }

    if (filter.accountType && filter.accountType !== 'ALL') {
      whereClauses.push(`account_type = $${paramIdx++}`);
      values.push(filter.accountType);
    }

    if (filter.search) {
      whereClauses.push(
        `(LOWER(owner_name) LIKE $${paramIdx} OR LOWER(bank_name) LIKE $${paramIdx} OR account_number LIKE $${paramIdx} OR LOWER(ifsc_code) LIKE $${paramIdx} OR LOWER(city) LIKE $${paramIdx})`,
      );
      values.push(`%${filter.search.toLowerCase()}%`);
      paramIdx++;
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await this.storeService.query(
      `SELECT COUNT(*) FROM banks ${whereSql}`,
      values,
    );
    const total = parseInt(countRes.rows[0].count, 10);

    const sortByMap: Record<string, string> = {
      ownerName: 'owner_name',
      bankName: 'bank_name',
      monthlySettlementAmt: 'monthly_settlement_amt',
    };
    const sortCol = sortByMap[filter.sortBy || 'ownerName'] || 'owner_name';
    const sortOrder =
      (filter.sortOrder || 'asc').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const dataRes = await this.storeService.query(
      `SELECT * FROM banks ${whereSql} ORDER BY ${sortCol} ${sortOrder} LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...values, pageSize, offset],
    );

    const paginatedData = dataRes.rows.map(mapBankRow);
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
    const res = await this.storeService.query('SELECT * FROM banks');
    const banks = res.rows.map(mapBankRow);

    const totalMonthlySettlement = banks.reduce(
      (acc: number, curr: any) => acc + (curr.monthlySettlementAmt || 0),
      0,
    );
    const totalDisbursedYTD = banks.reduce(
      (acc: number, curr: any) => acc + (curr.totalSettledYTD || 0),
      0,
    );
    const verifiedOwnersCount = banks.filter(
      (b: any) => b.verificationStatus === 'Verified',
    ).length;
    const pendingPayoutsCount = banks.filter(
      (b: any) => b.payoutStatus === 'On Hold (KYC Pending)',
    ).length;

    const linkedTankersSet = new Set<string>();
    banks.forEach((b: any) => {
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
    const res = await this.storeService.query(
      'SELECT * FROM banks WHERE id = $1',
      [id],
    );
    if (res.rows.length === 0) {
      throw new NotFoundException(`Bank record with ID "${id}" not found`);
    }
    return mapBankRow(res.rows[0]);
  }

  async create(dto: CreateBankDto) {
    const id = `OBNK-${Date.now().toString().slice(-4)}`;
    const masked = `•••• •••• ${dto.accountNumber.slice(-4)}`;
    const settlementAmt = dto.monthlySettlementAmt || 0;
    const settlementDisplay = `₹${settlementAmt.toLocaleString('en-IN')}`;
    const createdDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const res = await this.storeService.query(
      `INSERT INTO banks (
        id, owner_name, owner_phone, pan_number, assigned_tankers, bank_name,
        account_holder, account_number, masked_account_number, account_type,
        ifsc_code, branch_name, city, state, upi_id, verification_status,
        payout_status, is_primary_payout_account, monthly_settlement_amt,
        monthly_settlement_display, total_settled_ytd, total_settled_ytd_display,
        tds_declaration_submitted, created_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24)
      RETURNING *`,
      [
        id,
        dto.ownerName,
        dto.ownerPhone,
        dto.panNumber,
        dto.assignedTankers || [],
        dto.bankName,
        dto.accountHolder,
        dto.accountNumber,
        masked,
        dto.accountType,
        dto.ifscCode,
        dto.branchName || null,
        dto.city || null,
        dto.state || null,
        dto.upiId || null,
        'Verified',
        'Ready for Payout',
        false,
        settlementAmt,
        settlementDisplay,
        0,
        '₹0',
        true,
        createdDate,
      ],
    );

    return mapBankRow(res.rows[0]);
  }

  async update(id: string, dto: UpdateBankDto) {
    const existing = await this.findOne(id);

    const ownerName = dto.ownerName !== undefined ? dto.ownerName : existing.ownerName;
    const ownerPhone = dto.ownerPhone !== undefined ? dto.ownerPhone : existing.ownerPhone;
    const panNumber = dto.panNumber !== undefined ? dto.panNumber : existing.panNumber;
    const assignedTankers = dto.assignedTankers !== undefined ? dto.assignedTankers : existing.assignedTankers;
    const bankName = dto.bankName !== undefined ? dto.bankName : existing.bankName;
    const accountHolder = dto.accountHolder !== undefined ? dto.accountHolder : existing.accountHolder;
    const accountNumber = dto.accountNumber !== undefined ? dto.accountNumber : existing.accountNumber;
    const maskedAccountNumber = dto.accountNumber ? `•••• •••• ${dto.accountNumber.slice(-4)}` : existing.maskedAccountNumber;
    const accountType = dto.accountType !== undefined ? dto.accountType : existing.accountType;
    const ifscCode = dto.ifscCode !== undefined ? dto.ifscCode : existing.ifscCode;
    const branchName = dto.branchName !== undefined ? dto.branchName : existing.branchName;
    const city = dto.city !== undefined ? dto.city : existing.city;
    const state = dto.state !== undefined ? dto.state : existing.state;
    const upiId = dto.upiId !== undefined ? dto.upiId : existing.upiId;
    const monthlySettlementAmt = dto.monthlySettlementAmt !== undefined ? dto.monthlySettlementAmt : existing.monthlySettlementAmt;
    const monthlySettlementDisplay = `₹${monthlySettlementAmt.toLocaleString('en-IN')}`;

    const res = await this.storeService.query(
      `UPDATE banks SET
        owner_name = $1, owner_phone = $2, pan_number = $3, assigned_tankers = $4,
        bank_name = $5, account_holder = $6, account_number = $7, masked_account_number = $8,
        account_type = $9, ifsc_code = $10, branch_name = $11, city = $12, state = $13,
        upi_id = $14, monthly_settlement_amt = $15, monthly_settlement_display = $16,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $17 RETURNING *`,
      [
        ownerName,
        ownerPhone,
        panNumber,
        assignedTankers,
        bankName,
        accountHolder,
        accountNumber,
        maskedAccountNumber,
        accountType,
        ifscCode,
        branchName,
        city,
        state,
        upiId,
        monthlySettlementAmt,
        monthlySettlementDisplay,
        id,
      ],
    );

    return mapBankRow(res.rows[0]);
  }

  async remove(id: string) {
    const existing = await this.findOne(id);
    await this.storeService.query('DELETE FROM banks WHERE id = $1', [id]);
    return { success: true, removedId: id, bank: existing };
  }

  async updateVerification(
    id: string,
    verificationStatus: string,
    payoutStatus?: string,
  ) {
    const res = await this.storeService.query(
      `UPDATE banks SET
        verification_status = $1,
        payout_status = COALESCE($2, payout_status),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3 RETURNING *`,
      [verificationStatus, payoutStatus || null, id],
    );
    if (res.rows.length === 0) {
      throw new NotFoundException(`Bank record with ID "${id}" not found`);
    }
    return mapBankRow(res.rows[0]);
  }

  async setPrimaryAccount(id: string) {
    const bank = await this.findOne(id);

    await this.storeService.query(
      `UPDATE banks SET
        is_primary_payout_account = (CASE WHEN id = $1 THEN true ELSE false END)
      WHERE owner_name = $2`,
      [id, bank.ownerName],
    );

    return this.findOne(id);
  }
}
