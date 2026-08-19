import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { StoreService } from '../../database/store.service';
import { LoginDto } from './dto/login.dto';
import { RegisterOwnerDto } from './dto/register-owner.dto';
import { RegisterCompanyDto } from './dto/register-company.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class AuthService {
  constructor(
    private storeService: StoreService,
    private jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const { email, role } = loginDto;

    let user = this.storeService.users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      // Create new user if logging in for demo
      user = {
        id: `USR-${Date.now().toString().slice(-4)}`,
        name: email.split('@')[0].toUpperCase(),
        email: email,
        phone: '+91 98765 43210',
        category: role === 'FLEET_OWNER' ? 'Owners' : 'Companies',
        company: 'FluidLogix Enterprise',
        role: role || 'SUPER_ADMIN',
        verified: 'Verified',
        status: 'Active',
        dateRegistered: new Date().toISOString().split('T')[0],
      };
      this.storeService.users.push(user);
    }

    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role || 'SUPER_ADMIN',
      category: user.category,
    };

    const token = this.jwtService.sign(payload);

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        category: user.category,
        role: user.role || 'SUPER_ADMIN',
        company: user.company,
        verified: user.verified,
      },
    };
  }

  async registerOwner(dto: RegisterOwnerDto) {
    const existing = this.storeService.users.find(
      (u) => u.email.toLowerCase() === dto.email.toLowerCase(),
    );

    if (existing) {
      throw new BadRequestException('A user with this email address already exists');
    }

    const newUser = {
      id: `USR-O${Date.now().toString().slice(-4)}`,
      name: dto.name,
      email: dto.email,
      phone: dto.phone,
      company: dto.company,
      category: 'Owners',
      role: 'FLEET_OWNER',
      fleetSize: dto.fleetSize || 1,
      vehiclesCount: dto.fleetSize || 1,
      driversCount: dto.fleetSize || 1,
      verified: 'Pending',
      status: 'Active',
      dateRegistered: new Date().toISOString().split('T')[0],
      panNumber: dto.panNumber,
    };

    this.storeService.users.push(newUser);

    const payload = { sub: newUser.id, email: newUser.email, role: newUser.role };
    const token = this.jwtService.sign(payload);

    return {
      token,
      user: newUser,
    };
  }

  async registerCompany(dto: RegisterCompanyDto) {
    const existing = this.storeService.users.find(
      (u) => u.email.toLowerCase() === dto.email.toLowerCase(),
    );

    if (existing) {
      throw new BadRequestException('A company with this email address already exists');
    }

    const newCompany = {
      id: `USR-C${Date.now().toString().slice(-4)}`,
      name: dto.companyName,
      contactPerson: dto.contactPerson,
      email: dto.email,
      phone: dto.phone,
      category: 'Companies',
      role: 'COMPANY_ADMIN',
      gstNumber: dto.gstNumber,
      vehiclesCount: 0,
      driversCount: 0,
      activeFleetCount: 0,
      verified: 'Pending',
      status: 'Active',
      dateRegistered: new Date().toISOString().split('T')[0],
    };

    this.storeService.users.push(newCompany);

    const payload = { sub: newCompany.id, email: newCompany.email, role: newCompany.role };
    const token = this.jwtService.sign(payload);

    return {
      token,
      user: newCompany,
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    return {
      sent: true,
      message: `6-digit verification code dispatched to ${dto.identifier}`,
      demoOtp: '123456',
      expirySeconds: 600,
    };
  }

  async verifyOtp(dto: VerifyOtpDto) {
    if (dto.otp !== '123456') {
      throw new BadRequestException('Invalid OTP verification code');
    }

    return {
      verified: true,
      resetToken: `reset_token_${Date.now()}`,
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    return {
      updated: true,
      message: 'Your password has been securely updated',
    };
  }
}
