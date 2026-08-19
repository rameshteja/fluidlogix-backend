import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { FleetFilterDto } from './dto/fleet-filter.dto';

@Injectable()
export class FleetService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: FleetFilterDto) {
    let result = [...this.storeService.fleet];

    if (filter.status && filter.status !== 'ALL') {
      result = result.filter((v) => v.status === filter.status);
    }

    if (filter.tankerType && filter.tankerType !== 'ALL') {
      result = result.filter((v) => v.tankerType === filter.tankerType);
    }

    if (filter.material && filter.material !== 'ALL') {
      result = result.filter((v) => v.material === filter.material);
    }

    if (filter.company && filter.company !== 'ALL') {
      result = result.filter((v) =>
        v.company.toLowerCase().includes(filter.company.toLowerCase()),
      );
    }

    if (filter.owner && filter.owner !== 'ALL') {
      result = result.filter((v) =>
        v.owner.toLowerCase().includes(filter.owner.toLowerCase()),
      );
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (v) =>
          v.plateNo.toLowerCase().includes(q) ||
          v.id.toLowerCase().includes(q) ||
          v.driver.toLowerCase().includes(q) ||
          v.owner.toLowerCase().includes(q) ||
          v.company.toLowerCase().includes(q),
      );
    }

    const total = result.length;

    // Status counts for tabs
    const allFleet = this.storeService.fleet;
    const statusCounts = {
      all: allFleet.length,
      active: allFleet.filter((v) => v.status === 'Active').length,
      transit: allFleet.filter((v) => v.status === 'Transit').length,
      maintenance: allFleet.filter((v) => v.status === 'Maintenance').length,
      idle: allFleet.filter((v) => v.status === 'Idle').length,
    };

    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const paginatedData = result.slice((page - 1) * pageSize, page * pageSize);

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
    const vehicle = this.storeService.fleet.find(
      (v) => v.id.toLowerCase() === id.toLowerCase() || v.plateNo.toLowerCase() === id.toLowerCase(),
    );

    if (!vehicle) {
      throw new NotFoundException(`Fleet vehicle with ID/Plate "${id}" not found`);
    }

    return vehicle;
  }

  async create(dto: CreateVehicleDto) {
    const capacityVal = Number(dto.capacity);
    const newVehicle = {
      id: `TK-${(this.storeService.fleet.length + 1).toString().padStart(3, '0')}`,
      ...dto,
      capacity: capacityVal,
      capacityDisplay: `${capacityVal.toLocaleString('en-IN')} L`,
      registrationDate: new Date().toISOString().split('T')[0],
      gpsStatus: 'Online',
    };

    this.storeService.fleet.unshift(newVehicle);
    return newVehicle;
  }

  async update(id: string, dto: UpdateVehicleDto) {
    const index = this.storeService.fleet.findIndex(
      (v) => v.id.toLowerCase() === id.toLowerCase(),
    );

    if (index === -1) {
      throw new NotFoundException(`Fleet vehicle with ID "${id}" not found`);
    }

    const current = this.storeService.fleet[index];
    const updated = {
      ...current,
      ...dto,
    };

    if (dto.capacity) {
      const capacityVal = Number(dto.capacity);
      updated.capacity = capacityVal;
      updated.capacityDisplay = `${capacityVal.toLocaleString('en-IN')} L`;
    }

    this.storeService.fleet[index] = updated;
    return updated;
  }

  async remove(id: string) {
    const index = this.storeService.fleet.findIndex(
      (v) => v.id.toLowerCase() === id.toLowerCase(),
    );

    if (index === -1) {
      throw new NotFoundException(`Fleet vehicle with ID "${id}" not found`);
    }

    const removed = this.storeService.fleet.splice(index, 1)[0];
    return { success: true, removedId: id, vehicle: removed };
  }

  async updateStatus(id: string, status: string) {
    const vehicle = await this.findOne(id);
    vehicle.status = status;
    return vehicle;
  }
}
