import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';

export const CAPABILITY_CATEGORIES = [
  {
    id: 'fleet-assets',
    title: 'Fleet & Asset Management',
    code: 'FLEET',
    iconName: 'Truck',
    description: 'Tankers, chemical carriers, telematics, GPS units, and calibration certificates.',
    modules: [
      {
        id: 'tankers-registry',
        name: 'Tankers & Truck Registry',
        code: 'FLT_REG',
        description: 'Manage tanker specifications, registration numbers, carrying capacity, and ownership.',
        categoryId: 'fleet-assets',
        availableActions: ['view', 'add', 'edit', 'delete', 'export', 'print', 'audit'],
        riskLevel: 'medium',
      },
      {
        id: 'driver-licensing',
        name: 'Driver Roster & Hazmat Licenses',
        code: 'FLT_DRV',
        description: 'Driver master profiles, hazardous endorsement verifications, and medical fitness.',
        categoryId: 'fleet-assets',
        availableActions: ['view', 'add', 'edit', 'delete', 'export', 'print', 'approve', 'audit'],
        riskLevel: 'high',
      },
    ],
  },
  {
    id: 'load-dispatch',
    title: 'Daily Load Logs & Hazardous Dispatch',
    code: 'DISPATCH',
    iconName: 'FileText',
    description: 'Decanting operations, electronic weighbridge slips, hazardous manifest TREM cards.',
    modules: [
      {
        id: 'load-entries',
        name: 'Daily Load Log Entries',
        code: 'DSP_LOG',
        description: 'Real-time decanting logs, density/dip measurements, chemical grade selection, and seal numbers.',
        categoryId: 'load-dispatch',
        availableActions: ['view', 'add', 'edit', 'delete', 'export', 'print', 'approve', 'audit'],
        riskLevel: 'high',
      },
    ],
  },
  {
    id: 'billing-finance',
    title: 'Billing, Invoicing & Freight Settlement',
    code: 'BILLING',
    iconName: 'CreditCard',
    description: 'Customer freight invoices, transporter detention settlement, GST generation.',
    modules: [
      {
        id: 'customer-invoicing',
        name: 'Customer Freight Invoicing',
        code: 'BIL_INV',
        description: 'Generate tax invoices for industrial clients, calculate multi-drop freight charges.',
        categoryId: 'billing-finance',
        availableActions: ['view', 'add', 'edit', 'delete', 'export', 'print', 'approve', 'audit'],
        riskLevel: 'critical',
      },
    ],
  },
];

function mapRoleRow(row: any) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    badgeColor: row.badge_color,
    userCount: parseInt(row.user_count || 0, 10),
    isSystemLocked: row.is_system_locked,
    securityLevel: row.security_level,
    permissions:
      typeof row.permissions === 'string'
        ? JSON.parse(row.permissions)
        : row.permissions,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

@Injectable()
export class CapabilitiesService {
  constructor(private storeService: StoreService) {}

  async getRoles() {
    const res = await this.storeService.query('SELECT * FROM roles ORDER BY created_at ASC');
    return res.rows.map(mapRoleRow);
  }

  async getMatrix() {
    const roles = await this.getRoles();
    return {
      categories: CAPABILITY_CATEGORIES,
      roles,
    };
  }

  async findRoleById(id: string) {
    const res = await this.storeService.query(
      'SELECT * FROM roles WHERE LOWER(id) = LOWER($1) OR LOWER(code) = LOWER($1)',
      [id],
    );

    if (res.rows.length === 0) {
      throw new NotFoundException(`Role with ID "${id}" not found`);
    }

    return mapRoleRow(res.rows[0]);
  }

  async createRole(dto: { name: string; code: string; description: string; permissions?: any }) {
    const countRes = await this.storeService.query('SELECT COUNT(*) FROM roles');
    const totalCount = parseInt(countRes.rows[0].count, 10);
    const id = `ROLE-${(totalCount + 1).toString().padStart(2, '0')}`;
    const code = dto.code.toUpperCase();
    const badgeColor = 'bg-blue-500/15 text-blue-500 border-blue-500/30';
    const permissions = JSON.stringify(dto.permissions || {});

    const res = await this.storeService.query(
      `INSERT INTO roles (
        id, name, code, description, badge_color, user_count, is_system_locked,
        security_level, permissions
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [id, dto.name, code, dto.description, badgeColor, 0, false, 'Standard', permissions],
    );

    return mapRoleRow(res.rows[0]);
  }

  async updateRole(id: string, dto: { name?: string; description?: string; permissions?: any }) {
    const existing = await this.findRoleById(id);

    const name = dto.name !== undefined ? dto.name : existing.name;
    const description = dto.description !== undefined ? dto.description : existing.description;
    const permissions = dto.permissions !== undefined ? JSON.stringify(dto.permissions) : JSON.stringify(existing.permissions);

    const res = await this.storeService.query(
      `UPDATE roles SET
        name = $1, description = $2, permissions = $3, updated_at = CURRENT_TIMESTAMP
      WHERE LOWER(id) = LOWER($4) RETURNING *`,
      [name, description, permissions, id],
    );

    return mapRoleRow(res.rows[0]);
  }

  async removeRole(id: string) {
    const role = await this.findRoleById(id);
    if (role.isSystemLocked) {
      throw new NotFoundException(`System locked role "${role.name}" cannot be deleted`);
    }

    await this.storeService.query('DELETE FROM roles WHERE LOWER(id) = LOWER($1)', [id]);
    return { success: true, removedId: id, role };
  }

  async getRoleUsers() {
    const res = await this.storeService.query("SELECT * FROM users WHERE status = 'Active' LIMIT 5");
    return res.rows.map((u: any, idx: number) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      designation: u.category === 'Drivers' ? 'Driver Operator' : 'Fleet Administrator',
      roleId: idx === 0 ? 'ROLE-01' : 'ROLE-02',
      department: 'Fleet & Logistics Operations',
      status: u.status,
      assignedOn: u.date_registered,
    }));
  }
}
