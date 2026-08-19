import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { FleetFilterDto } from './dto/fleet-filter.dto';

function mapFleetRow(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    plateNo: row.plate_no,
    tankerType: row.tanker_type,
    capacity: parseInt(row.capacity, 10),
    capacityDisplay:
      row.capacity_display ||
      `${parseInt(row.capacity, 10).toLocaleString('en-IN')} L`,
    owner: row.owner,
    driver: row.driver,
    company: row.company,
    material: row.material,
    status: row.status,
    lastServiceDate: row.last_service_date
      ? new Date(row.last_service_date).toISOString().split('T')[0]
      : null,
    currentLocation: row.current_location,
    registrationDate: row.registration_date
      ? new Date(row.registration_date).toISOString().split('T')[0]
      : null,
    gpsStatus: row.gps_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

@Injectable()
export class FleetService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: FleetFilterDto) {
    const whereClauses: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (filter.status && filter.status !== 'ALL') {
      whereClauses.push(`status = $${paramIdx++}`);
      values.push(filter.status);
    }

    if (filter.tankerType && filter.tankerType !== 'ALL') {
      whereClauses.push(`tanker_type = $${paramIdx++}`);
      values.push(filter.tankerType);
    }

    if (filter.material && filter.material !== 'ALL') {
      whereClauses.push(`material = $${paramIdx++}`);
      values.push(filter.material);
    }

    if (filter.company && filter.company !== 'ALL') {
      whereClauses.push(`LOWER(company) LIKE $${paramIdx++}`);
      values.push(`%${filter.company.toLowerCase()}%`);
    }

    if (filter.owner && filter.owner !== 'ALL') {
      whereClauses.push(`LOWER(owner) LIKE $${paramIdx++}`);
      values.push(`%${filter.owner.toLowerCase()}%`);
    }

    if (filter.search) {
      whereClauses.push(
        `(LOWER(plate_no) LIKE $${paramIdx} OR LOWER(id) LIKE $${paramIdx} OR LOWER(driver) LIKE $${paramIdx} OR LOWER(owner) LIKE $${paramIdx} OR LOWER(company) LIKE $${paramIdx})`,
      );
      values.push(`%${filter.search.toLowerCase()}%`);
      paramIdx++;
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await this.storeService.query(
      `SELECT COUNT(*) FROM fleet ${whereSql}`,
      values,
    );
    const total = parseInt(countRes.rows[0].count, 10);

    const allFleetRes = await this.storeService.query('SELECT status FROM fleet');
    const allFleetStatuses = allFleetRes.rows.map((r: any) => r.status);
    const statusCounts = {
      all: allFleetStatuses.length,
      active: allFleetStatuses.filter((s: string) => s === 'Active').length,
      transit: allFleetStatuses.filter((s: string) => s === 'Transit').length,
      maintenance: allFleetStatuses.filter((s: string) => s === 'Maintenance').length,
      idle: allFleetStatuses.filter((s: string) => s === 'Idle').length,
    };

    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const dataRes = await this.storeService.query(
      `SELECT * FROM fleet ${whereSql} ORDER BY created_at DESC LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...values, pageSize, offset],
    );

    const paginatedData = dataRes.rows.map(mapFleetRow);
    const totalPages = Math.ceil(total / pageSize) || 1;

    return {
      data: paginatedData,
      total,
      page,
      pageSize,
      totalPages,
      statusCounts,
    };
  }

  async findOne(id: string) {
    const res = await this.storeService.query(
      'SELECT * FROM fleet WHERE LOWER(id) = LOWER($1) OR LOWER(plate_no) = LOWER($1)',
      [id],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`Fleet vehicle with ID/Plate "${id}" not found`);
    }

    return mapFleetRow(res.rows[0]);
  }

  async create(dto: CreateVehicleDto) {
    const countRes = await this.storeService.query('SELECT COUNT(*) FROM fleet');
    const totalCount = parseInt(countRes.rows[0].count, 10);
    const id = `TK-${(totalCount + 1).toString().padStart(3, '0')}`;
    const capacityVal = Number(dto.capacity);
    const capacityDisplay = `${capacityVal.toLocaleString('en-IN')} L`;
    const regDate = new Date().toISOString().split('T')[0];

    const res = await this.storeService.query(
      `INSERT INTO fleet (
        id, plate_no, tanker_type, capacity, capacity_display, owner, driver,
        company, material, status, last_service_date, current_location,
        registration_date, gps_status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      RETURNING *`,
      [
        id,
        dto.plateNo,
        dto.tankerType,
        capacityVal,
        capacityDisplay,
        dto.owner,
        dto.driver,
        dto.company,
        dto.material,
        dto.status || 'Active',
        dto.lastServiceDate || null,
        dto.currentLocation || null,
        regDate,
        'Online',
      ],
    );

    return mapFleetRow(res.rows[0]);
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const existing = await this.findOne(id);

    const plateNo = dto.plateNo !== undefined ? dto.plateNo : existing.plateNo;
    const tankerType = dto.tankerType !== undefined ? dto.tankerType : existing.tankerType;
    const capacity = dto.capacity !== undefined ? Number(dto.capacity) : existing.capacity;
    const capacityDisplay = `${capacity.toLocaleString('en-IN')} L`;
    const owner = dto.owner !== undefined ? dto.owner : existing.owner;
    const driver = dto.driver !== undefined ? dto.driver : existing.driver;
    const company = dto.company !== undefined ? dto.company : existing.company;
    const material = dto.material !== undefined ? dto.material : existing.material;
    const status = dto.status !== undefined ? dto.status : existing.status;
    const lastServiceDate = dto.lastServiceDate !== undefined ? dto.lastServiceDate : existing.lastServiceDate;
    const currentLocation = dto.currentLocation !== undefined ? dto.currentLocation : existing.currentLocation;

    const res = await this.storeService.query(
      `UPDATE fleet SET
        plate_no = $1, tanker_type = $2, capacity = $3, capacity_display = $4,
        owner = $5, driver = $6, company = $7, material = $8, status = $9,
        last_service_date = $10, current_location = $11, updated_at = CURRENT_TIMESTAMP
      WHERE LOWER(id) = LOWER($12) RETURNING *`,
      [
        plateNo,
        tankerType,
        capacity,
        capacityDisplay,
        owner,
        driver,
        company,
        material,
        status,
        lastServiceDate,
        currentLocation,
        id,
      ],
    );

    return mapFleetRow(res.rows[0]);
  }

  async remove(id: string) {
    const existing = await this.findOne(id);
    await this.storeService.query('DELETE FROM fleet WHERE LOWER(id) = LOWER($1)', [id]);
    return { success: true, removedId: id, vehicle: existing };
  }

  async updateStatus(id: string, status: string) {
    const res = await this.storeService.query(
      `UPDATE fleet SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE LOWER(id) = LOWER($2) RETURNING *`,
      [status, id],
    );
    if (res.rows.length === 0) {
      throw new NotFoundException(`Fleet vehicle with ID "${id}" not found`);
    }
    return mapFleetRow(res.rows[0]);
  }
}
