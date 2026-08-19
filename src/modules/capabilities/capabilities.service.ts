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

@Injectable()
export class CapabilitiesService {
  constructor(private storeService: StoreService) {}

  async getRoles() {
    return this.storeService.roles;
  }

  async getMatrix() {
    return {
      categories: CAPABILITY_CATEGORIES,
      roles: this.storeService.roles,
    };
  }

  async findRoleById(id: string) {
    const role = this.storeService.roles.find(
      (r) => r.id.toLowerCase() === id.toLowerCase() || r.code.toLowerCase() === id.toLowerCase(),
    );

    if (!role) {
      throw new NotFoundException(`Role with ID "${id}" not found`);
    }

    return role;
  }

  async createRole(dto: { name: string; code: string; description: string; permissions?: any }) {
    const newRole = {
      id: `ROLE-${(this.storeService.roles.length + 1).toString().padStart(2, '0')}`,
      name: dto.name,
      code: dto.code.toUpperCase(),
      description: dto.description,
      badgeColor: 'bg-blue-500/15 text-blue-500 border-blue-500/30',
      userCount: 0,
      isSystemLocked: false,
      securityLevel: 'Standard',
      permissions: dto.permissions || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.storeService.roles.push(newRole);
    return newRole;
  }

  async updateRole(id: string, dto: { name?: string; description?: string; permissions?: any }) {
    const role = await this.findRoleById(id);

    if (dto.name) role.name = dto.name;
    if (dto.description) role.description = dto.description;
    if (dto.permissions) role.permissions = dto.permissions;
    role.updatedAt = new Date().toISOString();

    return role;
  }

  async removeRole(id: string) {
    const role = await this.findRoleById(id);
    if (role.isSystemLocked) {
      throw new NotFoundException(`System locked role "${role.name}" cannot be deleted`);
    }

    const index = this.storeService.roles.findIndex((r) => r.id === role.id);
    const removed = this.storeService.roles.splice(index, 1)[0];
    return { success: true, removedId: id, role: removed };
  }

  async getRoleUsers() {
    return [
      {
        id: 'usr-01',
        name: 'Ramesh Teja (Root)',
        email: 'admin@fluidlogix.com',
        designation: 'Chief Technology Officer',
        roleId: 'ROLE-01',
        department: 'Executive & Systems',
        status: 'Active',
        assignedOn: '12 Jan 2026',
      },
      {
        id: 'usr-02',
        name: 'Ravi Kumar (Fleet Owner)',
        email: 'ravi.kumar@logisticsnet.in',
        designation: 'Key Fleet Partner',
        roleId: 'ROLE-02',
        department: 'Vendor Fleet Hub',
        status: 'Active',
        assignedOn: '18 Jan 2026',
      },
    ];
  }
}
