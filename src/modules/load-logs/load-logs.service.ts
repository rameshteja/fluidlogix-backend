import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { CreateLoadLogDto } from './dto/create-load-log.dto';
import { UpdateLoadLogDto } from './dto/update-load-log.dto';
import { LoadLogFilterDto } from './dto/load-log-filter.dto';

function mapLoadLogRow(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    date: row.date,
    vehicle: row.vehicle,
    driver: row.driver,
    driverPhone: row.driver_phone,
    company: row.company,
    material: row.material,
    category: row.category,
    weightKg: parseFloat(row.weight_kg || 0),
    weightDisplay:
      row.weight_display ||
      `${parseFloat(row.weight_kg || 0).toLocaleString('en-IN')} kg`,
    from: row.from_location,
    to: row.to_location,
    route: row.route,
    type: row.type,
    loadTime: row.load_time,
    unloadTime: row.unload_time,
    status: row.status,
    amount: parseFloat(row.amount || 0),
    sealNo: row.seal_no,
    hazardClass: row.hazard_class,
    createdAt: row.created_at,
  };
}

@Injectable()
export class LoadLogsService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: LoadLogFilterDto) {
    const whereClauses: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (filter.category && filter.category !== 'ALL') {
      whereClauses.push(`category = $${paramIdx++}`);
      values.push(filter.category);
    }

    if (filter.status && filter.status !== 'ALL') {
      whereClauses.push(`status = $${paramIdx++}`);
      values.push(filter.status);
    }

    if (filter.type && filter.type !== 'ALL') {
      whereClauses.push(`type = $${paramIdx++}`);
      values.push(filter.type);
    }

    if (filter.vehicle) {
      whereClauses.push(`LOWER(vehicle) = LOWER($${paramIdx++})`);
      values.push(filter.vehicle);
    }

    if (filter.company && filter.company !== 'ALL') {
      whereClauses.push(`LOWER(company) LIKE $${paramIdx++}`);
      values.push(`%${filter.company.toLowerCase()}%`);
    }

    if (filter.search) {
      whereClauses.push(
        `(LOWER(id) LIKE $${paramIdx} OR LOWER(vehicle) LIKE $${paramIdx} OR LOWER(driver) LIKE $${paramIdx} OR LOWER(company) LIKE $${paramIdx} OR LOWER(material) LIKE $${paramIdx} OR LOWER(from_location) LIKE $${paramIdx} OR LOWER(to_location) LIKE $${paramIdx})`,
      );
      values.push(`%${filter.search.toLowerCase()}%`);
      paramIdx++;
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await this.storeService.query(
      `SELECT COUNT(*) FROM load_logs ${whereSql}`,
      values,
    );
    const total = parseInt(countRes.rows[0].count, 10);

    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const dataRes = await this.storeService.query(
      `SELECT * FROM load_logs ${whereSql} ORDER BY created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...values, pageSize, offset],
    );

    const paginatedData = dataRes.rows.map(mapLoadLogRow);
    const totalPages = Math.ceil(total / pageSize) || 1;

    return {
      data: paginatedData,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async getStats() {
    const res = await this.storeService.query('SELECT * FROM load_logs');
    const logs = res.rows.map(mapLoadLogRow);

    const totalDispatches = logs.length;
    const completed = logs.filter((l: any) => l.status === 'Completed').length;
    const inTransit = logs.filter((l: any) => l.status === 'In Transit').length;
    const pending = logs.filter((l: any) => l.status === 'Pending').length;
    const cancelled = logs.filter((l: any) => l.status === 'Cancelled').length;

    const totalWeightKg = logs.reduce((acc: number, curr: any) => acc + (curr.weightKg || 0), 0);
    const totalAmount = logs.reduce((acc: number, curr: any) => acc + (curr.amount || 0), 0);

    return {
      totalDispatches,
      completed,
      inTransit,
      pending,
      cancelled,
      totalWeightKg,
      totalWeightDisplay: `${totalWeightKg.toLocaleString('en-IN')} kg`,
      totalAmount,
      totalAmountDisplay: `₹${totalAmount.toLocaleString('en-IN')}`,
    };
  }

  async findOne(id: string) {
    const res = await this.storeService.query(
      'SELECT * FROM load_logs WHERE LOWER(id) = LOWER($1)',
      [id],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`Load Log dispatch "${id}" not found`);
    }

    return mapLoadLogRow(res.rows[0]);
  }

  async create(dto: CreateLoadLogDto) {
    const id = `LOG-${Math.floor(1000 + Math.random() * 9000)}`;
    const weightVal = Number(dto.weightKg);
    const weightDisplay = `${weightVal.toLocaleString('en-IN')} kg`;
    const routeStr = `${dto.from} → ${dto.to}`;

    const res = await this.storeService.query(
      `INSERT INTO load_logs (
        id, date, vehicle, driver, driver_phone, company, material, category,
        weight_kg, weight_display, from_location, to_location, route, type,
        load_time, unload_time, status, amount, seal_no, hazard_class
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING *`,
      [
        id,
        dto.date,
        dto.vehicle,
        dto.driver,
        dto.driverPhone || null,
        dto.company,
        dto.material,
        dto.category,
        weightVal,
        weightDisplay,
        dto.from,
        dto.to,
        routeStr,
        dto.type,
        dto.loadTime || null,
        dto.unloadTime || null,
        dto.status || 'In Transit',
        dto.amount || 0,
        dto.sealNo || null,
        dto.hazardClass || null,
      ],
    );

    return mapLoadLogRow(res.rows[0]);
  }

  async update(id: string, dto: UpdateLoadLogDto) {
    const existing = await this.findOne(id);

    const dateVal = dto.date !== undefined ? dto.date : existing.date;
    const vehicle = dto.vehicle !== undefined ? dto.vehicle : existing.vehicle;
    const driver = dto.driver !== undefined ? dto.driver : existing.driver;
    const driverPhone = dto.driverPhone !== undefined ? dto.driverPhone : existing.driverPhone;
    const company = dto.company !== undefined ? dto.company : existing.company;
    const material = dto.material !== undefined ? dto.material : existing.material;
    const category = dto.category !== undefined ? dto.category : existing.category;
    const weightKg = dto.weightKg !== undefined ? Number(dto.weightKg) : existing.weightKg;
    const weightDisplay = `${weightKg.toLocaleString('en-IN')} kg`;
    const fromLoc = dto.from !== undefined ? dto.from : existing.from;
    const toLoc = dto.to !== undefined ? dto.to : existing.to;
    const routeStr = `${fromLoc} → ${toLoc}`;
    const typeVal = dto.type !== undefined ? dto.type : existing.type;
    const loadTime = dto.loadTime !== undefined ? dto.loadTime : existing.loadTime;
    const unloadTime = dto.unloadTime !== undefined ? dto.unloadTime : existing.unloadTime;
    const status = dto.status !== undefined ? dto.status : existing.status;
    const amount = dto.amount !== undefined ? dto.amount : existing.amount;
    const sealNo = dto.sealNo !== undefined ? dto.sealNo : existing.sealNo;
    const hazardClass = dto.hazardClass !== undefined ? dto.hazardClass : existing.hazardClass;

    const res = await this.storeService.query(
      `UPDATE load_logs SET
        date = $1, vehicle = $2, driver = $3, driver_phone = $4, company = $5,
        material = $6, category = $7, weight_kg = $8, weight_display = $9,
        from_location = $10, to_location = $11, route = $12, type = $13,
        load_time = $14, unload_time = $15, status = $16, amount = $17,
        seal_no = $18, hazard_class = $19
      WHERE LOWER(id) = LOWER($20) RETURNING *`,
      [
        dateVal,
        vehicle,
        driver,
        driverPhone,
        company,
        material,
        category,
        weightKg,
        weightDisplay,
        fromLoc,
        toLoc,
        routeStr,
        typeVal,
        loadTime,
        unloadTime,
        status,
        amount,
        sealNo,
        hazardClass,
        id,
      ],
    );

    return mapLoadLogRow(res.rows[0]);
  }

  async remove(id: string) {
    const existing = await this.findOne(id);
    await this.storeService.query('DELETE FROM load_logs WHERE LOWER(id) = LOWER($1)', [id]);
    return { success: true, removedId: id, loadLog: existing };
  }

  async updateStatus(id: string, status: string, unloadTime?: string) {
    const res = await this.storeService.query(
      `UPDATE load_logs SET
        status = $1,
        unload_time = COALESCE($2, unload_time)
      WHERE LOWER(id) = LOWER($3) RETURNING *`,
      [status, unloadTime || null, id],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`Load Log dispatch "${id}" not found`);
    }

    return mapLoadLogRow(res.rows[0]);
  }
}
