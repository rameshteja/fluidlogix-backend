import { Injectable, NotFoundException } from '@nestjs/common';
import { StoreService } from '../../database/store.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserFilterDto } from './dto/user-filter.dto';

@Injectable()
export class UsersService {
  constructor(private storeService: StoreService) {}

  async findAll(filter: UserFilterDto) {
    let result = [...this.storeService.users];

    if (filter.category) {
      result = result.filter((u) => u.category === filter.category);
    }

    if (filter.status && filter.status !== 'ALL') {
      result = result.filter((u) => u.status === filter.status);
    }

    if (filter.verified && filter.verified !== 'ALL') {
      result = result.filter((u) => u.verified === filter.verified);
    }

    if (filter.company && filter.company !== 'ALL') {
      result = result.filter(
        (u) => u.company && u.company.toLowerCase().includes(filter.company.toLowerCase()),
      );
    }

    if (filter.owner && filter.owner !== 'ALL') {
      result = result.filter(
        (u) => u.owner && u.owner.toLowerCase().includes(filter.owner.toLowerCase()),
      );
    }

    if (filter.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.includes(q) ||
          (u.company && u.company.toLowerCase().includes(q)),
      );
    }

    // Sort
    const sortBy = filter.sortBy || 'dateRegistered';
    const sortOrder = filter.sortOrder || 'desc';

    result.sort((a, b) => {
      let valA = a[sortBy] || '';
      let valB = b[sortBy] || '';
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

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

  async findOne(id: string) {
    const user = this.storeService.users.find((u) => u.id === id);
    if (!user) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }
    return user;
  }

  async create(dto: CreateUserDto) {
    const newUser = {
      id: `USR-${Date.now().toString().slice(-4)}`,
      ...dto,
      dateRegistered: new Date().toISOString().split('T')[0],
      vehiclesCount: dto.category === 'Owners' ? 1 : 0,
      driversCount: dto.category === 'Drivers' ? 1 : 0,
    };
    this.storeService.users.unshift(newUser);
    return newUser;
  }

  async update(id: string, dto: UpdateUserDto) {
    const userIndex = this.storeService.users.findIndex((u) => u.id === id);
    if (userIndex === -1) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    const updatedUser = {
      ...this.storeService.users[userIndex],
      ...dto,
    };

    this.storeService.users[userIndex] = updatedUser;
    return updatedUser;
  }

  async remove(id: string) {
    const userIndex = this.storeService.users.findIndex((u) => u.id === id);
    if (userIndex === -1) {
      throw new NotFoundException(`User with ID "${id}" not found`);
    }

    const removed = this.storeService.users.splice(userIndex, 1)[0];
    return { success: true, removedId: id, user: removed };
  }
}
