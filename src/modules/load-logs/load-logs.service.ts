import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { CreateLoadLogDto } from './dto/create-load-log.dto';
import { UpdateLoadLogDto } from './dto/update-load-log.dto';
import { LoadLogFilterDto } from './dto/load-log-filter.dto';

@Injectable()
export class LoadLogsService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: LoadLogFilterDto) {
    let result = [...this.storeService.loadLogs];

    if (filter.category && filter.category !== 'ALL') {
      result = result.filter((l) => l.category === filter.category);
    }

    if (filter.status && filter.status !== 'ALL') {
      result = result.filter((l) => l.status === filter.status);
    }

    if (filter.type && filter.type !== 'ALL') {
      result = result.filter((l) => l.type === filter.type);
    }

    if (filter.vehicle) {
      result = result.filter((l) => l.vehicle.toLowerCase() === filter.vehicle.toLowerCase());
    }

    if (filter.company && filter.company !== 'ALL') {
      result = result.filter((l) =>
        l.company.toLowerCase().includes(filter.company.toLowerCase()),
      );
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (l) =>
          l.id.toLowerCase().includes(q) ||
          l.vehicle.toLowerCase().includes(q) ||
          l.driver.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.material.toLowerCase().includes(q) ||
          l.from.toLowerCase().includes(q) ||
          l.to.toLowerCase().includes(q),
      );
    }

    const total = result.length;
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
    };
  }

  async getStats() {
    const logs = this.storeService.loadLogs;
    const totalDispatches = logs.length;
    const completed = logs.filter((l) => l.status === 'Completed').length;
    const inTransit = logs.filter((l) => l.status === 'In Transit').length;
    const pending = logs.filter((l) => l.status === 'Pending').length;
    const cancelled = logs.filter((l) => l.status === 'Cancelled').length;

    const totalWeightKg = logs.reduce((acc, curr) => acc + (curr.weightKg || 0), 0);
    const totalAmount = logs.reduce((acc, curr) => acc + (curr.amount || 0), 0);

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
    const log = this.storeService.loadLogs.find(
      (l) => l.id.toLowerCase() === id.toLowerCase(),
    );

    if (!log) {
      throw new NotFoundException(`Load Log dispatch "${id}" not found`);
    }

    return log;
  }

  async create(dto: CreateLoadLogDto) {
    const weightVal = Number(dto.weightKg);
    const newLog = {
      id: `LOG-${Math.floor(1000 + Math.random() * 9000)}`,
      ...dto,
      weightKg: weightVal,
      weightDisplay: `${weightVal.toLocaleString('en-IN')} kg`,
      route: `${dto.from} → ${dto.to}`,
      createdAt: new Date().toISOString(),
    };

    this.storeService.loadLogs.unshift(newLog);
    return newLog;
  }

  async update(id: string, dto: UpdateLoadLogDto) {
    const index = this.storeService.loadLogs.findIndex(
      (l) => l.id.toLowerCase() === id.toLowerCase(),
    );

    if (index === -1) {
      throw new NotFoundException(`Load Log dispatch "${id}" not found`);
    }

    const current = this.storeService.loadLogs[index];
    const updated = {
      ...current,
      ...dto,
    };

    if (dto.weightKg) {
      const weightVal = Number(dto.weightKg);
      updated.weightKg = weightVal;
      updated.weightDisplay = `${weightVal.toLocaleString('en-IN')} kg`;
    }

    if (dto.from || dto.to) {
      const fromLoc = dto.from || current.from;
      const toLoc = dto.to || current.to;
      updated.route = `${fromLoc} → ${toLoc}`;
    }

    this.storeService.loadLogs[index] = updated;
    return updated;
  }

  async remove(id: string) {
    const index = this.storeService.loadLogs.findIndex(
      (l) => l.id.toLowerCase() === id.toLowerCase(),
    );

    if (index === -1) {
      throw new NotFoundException(`Load Log dispatch "${id}" not found`);
    }

    const removed = this.storeService.loadLogs.splice(index, 1)[0];
    return { success: true, removedId: id, loadLog: removed };
  }

  async updateStatus(id: string, status: string, unloadTime?: string) {
    const log = await this.findOne(id);
    log.status = status;
    if (unloadTime) {
      log.unloadTime = unloadTime;
    }
    return log;
  }
}
