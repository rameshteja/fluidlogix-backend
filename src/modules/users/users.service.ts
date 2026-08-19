import { Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { StoreService } from '../../database/store.service';
import { EmailService } from '../email/email.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';

function mapUserRow(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    category: row.category,
    licenseNo: row.license_no,
    licenseExpiryDate: row.license_expiry_date
      ? new Date(row.license_expiry_date).toISOString().split('T')[0]
      : null,
    assignedVehicle: row.assigned_vehicle,
    company: row.company,
    owner: row.owner,
    verified: row.verified,
    status: row.status,
    vehiclesCount: row.vehicles_count ? parseInt(row.vehicles_count, 10) : 0,
    driversCount: row.drivers_count ? parseInt(row.drivers_count, 10) : 0,
    dateRegistered: row.date_registered
      ? new Date(row.date_registered).toISOString().split('T')[0]
      : null,
    profileImage: row.profile_image || null,
    addressProof: row.address_proof || null,
    drivingLicenseDoc: row.driving_license_doc || null,
    panCardDoc: row.pan_card_doc || null,
    companyRegistrationDoc: row.company_registration_doc || null,
    createdBy: row.created_by,
    updatedBy: row.updated_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

@Injectable()
export class UsersService {
  constructor(
    private storeService: StoreService,
    private emailService: EmailService,
  ) {}

  async findAll(filter: UserFilterDto) {
    const whereClauses: string[] = [];
    const values: any[] = [];
    let paramIdx = 1;

    if (filter.category) {
      whereClauses.push(`category = $${paramIdx++}`);
      values.push(filter.category);
    }

    if (filter.status && filter.status !== 'ALL') {
      whereClauses.push(`status = $${paramIdx++}`);
      values.push(filter.status);
    }

    if (filter.verified && filter.verified !== 'ALL') {
      whereClauses.push(`verified = $${paramIdx++}`);
      values.push(filter.verified);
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
        `(LOWER(name) LIKE $${paramIdx} OR LOWER(email) LIKE $${paramIdx} OR phone LIKE $${paramIdx} OR LOWER(company) LIKE $${paramIdx})`,
      );
      values.push(`%${filter.search.toLowerCase()}%`);
      paramIdx++;
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countRes = await this.storeService.query(
      `SELECT COUNT(*) FROM users ${whereSql}`,
      values,
    );
    const total = parseInt(countRes.rows[0].count, 10);

    const sortByMap: Record<string, string> = {
      dateRegistered: 'date_registered',
      name: 'name',
      email: 'email',
      category: 'category',
      status: 'status',
    };
    const sortCol = sortByMap[filter.sortBy || 'dateRegistered'] || 'created_at';
    const sortOrder =
      (filter.sortOrder || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const offset = (page - 1) * pageSize;

    const dataRes = await this.storeService.query(
      `SELECT * FROM users ${whereSql} ORDER BY ${sortCol} ${sortOrder} LIMIT $${paramIdx++} OFFSET $${paramIdx++}`,
      [...values, pageSize, offset],
    );

    const paginatedData = dataRes.rows.map(mapUserRow);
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

  async findOne(id: string) {
    const res = await this.storeService.query(
      'SELECT * FROM users WHERE id = $1',
      [id],
    );
    if (res.rows.length === 0) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }
    return mapUserRow(res.rows[0]);
  }

  async findByEmail(email: string) {
    const res = await this.storeService.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [email],
    );
    if (res.rows.length === 0) {
      return null;
    }
    return res.rows[0];
  }

  async create(dto: CreateUserDto & {
    profileImage?: string;
    addressProof?: string;
    drivingLicenseDoc?: string;
    panCardDoc?: string;
    companyRegistrationDoc?: string;
  }) {
    const id = `USR-${Date.now().toString().slice(-4)}`;
    const dateRegistered = new Date().toISOString().split('T')[0];
    const vehiclesCount = dto.category === 'Owners' ? 1 : 0;
    const driversCount = dto.category === 'Drivers' ? 1 : 0;

    const plainPassword = dto.password || 'Password123!';
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    const createdBy = dto.createdBy || 'usr-admin';
    const updatedBy = dto.updatedBy || createdBy;

    const res = await this.storeService.query(
      `INSERT INTO users (
        id, name, email, phone, category, password, license_no, license_expiry_date,
        assigned_vehicle, company, owner, verified, status, vehicles_count,
        drivers_count, date_registered, profile_image, address_proof,
        driving_license_doc, pan_card_doc, company_registration_doc, created_by, updated_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
      RETURNING *`,
      [
        id,
        dto.name,
        dto.email,
        dto.phone,
        dto.category,
        hashedPassword,
        dto.licenseNo || null,
        dto.licenseExpiryDate || null,
        dto.assignedVehicle || null,
        dto.company || null,
        dto.owner || null,
        dto.verified || 'Verified',
        dto.status || 'Active',
        vehiclesCount,
        driversCount,
        dateRegistered,
        dto.profileImage || null,
        dto.addressProof || null,
        dto.drivingLicenseDoc || null,
        dto.panCardDoc || null,
        dto.companyRegistrationDoc || null,
        createdBy,
        updatedBy,
      ],
    );

    const user = mapUserRow(res.rows[0]);

    // Lookup owner email if applicable
    let ownerEmail: string | undefined;
    if (dto.owner) {
      const ownerRes = await this.storeService.query(
        'SELECT email FROM users WHERE LOWER(name) LIKE LOWER($1) AND category = $2 LIMIT 1',
        [`%${dto.owner}%`, 'Owners'],
      );
      if (ownerRes.rows.length > 0) {
        ownerEmail = ownerRes.rows[0].email;
      }
    }

    // Send Registration Email Notification
    await this.emailService.sendUserRegistrationEmail(user, ownerEmail);

    return user;
  }

  async update(id: string, dto: UpdateUserDto & {
    password?: string;
    updatedBy?: string;
    profileImage?: string;
    addressProof?: string;
    drivingLicenseDoc?: string;
    panCardDoc?: string;
    companyRegistrationDoc?: string;
  }) {
    const existing = await this.findOne(id);

    const updatedName = dto.name !== undefined ? dto.name : existing.name;
    const updatedEmail = dto.email !== undefined ? dto.email : existing.email;
    const updatedPhone = dto.phone !== undefined ? dto.phone : existing.phone;
    const updatedCategory =
      dto.category !== undefined ? dto.category : existing.category;
    const updatedLicenseNo =
      dto.licenseNo !== undefined ? dto.licenseNo : existing.licenseNo;
    const updatedLicenseExpiry =
      dto.licenseExpiryDate !== undefined
        ? dto.licenseExpiryDate
        : existing.licenseExpiryDate;
    const updatedVehicle =
      dto.assignedVehicle !== undefined
        ? dto.assignedVehicle
        : existing.assignedVehicle;
    const updatedCompany =
      dto.company !== undefined ? dto.company : existing.company;
    const updatedOwner =
      dto.owner !== undefined ? dto.owner : existing.owner;
    const updatedVerified =
      dto.verified !== undefined ? dto.verified : existing.verified;
    const updatedStatus =
      dto.status !== undefined ? dto.status : existing.status;
    const updatedProfileImage =
      dto.profileImage !== undefined ? dto.profileImage : existing.profileImage;
    const updatedAddressProof =
      dto.addressProof !== undefined ? dto.addressProof : existing.addressProof;
    const updatedDrivingLicenseDoc =
      dto.drivingLicenseDoc !== undefined ? dto.drivingLicenseDoc : existing.drivingLicenseDoc;
    const updatedPanCardDoc =
      dto.panCardDoc !== undefined ? dto.panCardDoc : existing.panCardDoc;
    const updatedCompanyRegDoc =
      dto.companyRegistrationDoc !== undefined ? dto.companyRegistrationDoc : existing.companyRegistrationDoc;
    const updatedBy = dto.updatedBy || 'usr-admin';

    let passwordClause = '';
    const params: any[] = [
      updatedName,
      updatedEmail,
      updatedPhone,
      updatedCategory,
      updatedLicenseNo,
      updatedLicenseExpiry,
      updatedVehicle,
      updatedCompany,
      updatedOwner,
      updatedVerified,
      updatedStatus,
      updatedProfileImage,
      updatedAddressProof,
      updatedDrivingLicenseDoc,
      updatedPanCardDoc,
      updatedCompanyRegDoc,
      updatedBy,
      id,
    ];

    if (dto.password) {
      const hashedPassword = await bcrypt.hash(dto.password, 10);
      passwordClause = ', password = $' + (params.length + 1);
      params.push(hashedPassword);
    }

    const sql = `UPDATE users SET
        name = $1, email = $2, phone = $3, category = $4, license_no = $5,
        license_expiry_date = $6, assigned_vehicle = $7, company = $8, owner = $9,
        verified = $10, status = $11, profile_image = $12, address_proof = $13,
        driving_license_doc = $14, pan_card_doc = $15, company_registration_doc = $16,
        updated_by = $17, updated_at = CURRENT_TIMESTAMP ${passwordClause}
      WHERE id = $18 RETURNING *`;

    const res = await this.storeService.query(sql, params);

    return mapUserRow(res.rows[0]);
  }

  async remove(id: string) {
    const existing = await this.findOne(id);
    await this.storeService.query('DELETE FROM users WHERE id = $1', [id]);
    return { success: true, removedId: id, user: existing };
  }
}
