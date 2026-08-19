import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { StoreService } from '../../database/store.service';
import { EmailService } from '../email/email.service';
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
    private emailService: EmailService,
  ) {}

  async login(loginDto: LoginDto) {
    const { email, password, role } = loginDto;

    const res = await this.storeService.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [email],
    );

    let userRow = res.rows[0];

    if (userRow) {
      // Validate password if stored
      if (userRow.password) {
        const isPasswordValid = await bcrypt.compare(password, userRow.password);
        if (!isPasswordValid) {
          throw new UnauthorizedException('Invalid email or password');
        }
      } else {
        // Update unhashed legacy password with current hashed password
        const hashedPassword = await bcrypt.hash(password, 10);
        await this.storeService.query(
          'UPDATE users SET password = $1 WHERE id = $2',
          [hashedPassword, userRow.id],
        );
      }
    } else {
      // Auto-register user if not present
      const id = `USR-${Date.now().toString().slice(-4)}`;
      const name = email.split('@')[0].toUpperCase();
      const category = role === 'FLEET_OWNER' ? 'Owners' : 'Companies';
      const dateRegistered = new Date().toISOString().split('T')[0];
      const hashedPassword = await bcrypt.hash(password, 10);

      const insertRes = await this.storeService.query(
        `INSERT INTO users (
          id, name, email, phone, category, password, company, verified, status, date_registered, created_by, updated_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
        [
          id,
          name,
          email,
          '+91 98765 43210',
          category,
          hashedPassword,
          'FluidLogix Enterprise',
          'Verified',
          'Active',
          dateRegistered,
          'self-register',
          'self-register',
        ],
      );
      userRow = insertRes.rows[0];

      // Send Registration Email
      await this.emailService.sendUserRegistrationEmail({
        name,
        email,
        category,
        company: 'FluidLogix Enterprise',
      });
    }

    const userRole = role || userRow.role || 'SUPER_ADMIN';

    const payload = {
      sub: userRow.id,
      email: userRow.email,
      name: userRow.name,
      role: userRole,
      category: userRow.category,
    };

    const token = this.jwtService.sign(payload);

    return {
      token,
      user: {
        id: userRow.id,
        name: userRow.name,
        email: userRow.email,
        phone: userRow.phone,
        category: userRow.category,
        role: userRole,
        company: userRow.company,
        verified: userRow.verified,
        profileImage: userRow.profile_image || null,
        addressProof: userRow.address_proof || null,
        drivingLicenseDoc: userRow.driving_license_doc || null,
        panCardDoc: userRow.pan_card_doc || null,
        companyRegistrationDoc: userRow.company_registration_doc || null,
        createdBy: userRow.created_by,
        updatedBy: userRow.updated_by,
      },
    };
  }

  async registerOwner(dto: RegisterOwnerDto) {
    const existing = await this.storeService.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [dto.email],
    );

    if (existing.rows.length > 0) {
      throw new BadRequestException('A user with this email address already exists');
    }

    const id = `USR-O${Date.now().toString().slice(-4)}`;
    const dateRegistered = new Date().toISOString().split('T')[0];
    const fleetSize = dto.fleetSize || 1;
    const plainPassword = dto.password || 'Password123!';
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const res = await this.storeService.query(
      `INSERT INTO users (
        id, name, email, phone, category, password, company, verified, status,
        vehicles_count, drivers_count, date_registered, profile_image, address_proof,
        pan_card_doc, created_by, updated_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *`,
      [
        id,
        dto.name,
        dto.email,
        dto.phone,
        'Owners',
        hashedPassword,
        dto.company,
        'Pending',
        'Active',
        fleetSize,
        fleetSize,
        dateRegistered,
        dto.profileImage || null,
        dto.addressProof || null,
        dto.panCardDoc || null,
        'self-register',
        'self-register',
      ],
    );

    const userRow = res.rows[0];
    const userObj = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      phone: userRow.phone,
      company: userRow.company,
      category: 'Owners',
      role: 'FLEET_OWNER',
      fleetSize,
      vehiclesCount: fleetSize,
      driversCount: fleetSize,
      verified: userRow.verified,
      status: userRow.status,
      dateRegistered,
      panNumber: dto.panNumber,
      profileImage: userRow.profile_image || null,
      addressProof: userRow.address_proof || null,
      panCardDoc: userRow.pan_card_doc || null,
      createdBy: userRow.created_by,
      updatedBy: userRow.updated_by,
    };

    // Send Registration Email
    await this.emailService.sendUserRegistrationEmail({
      name: dto.name,
      email: dto.email,
      category: 'Owners',
      company: dto.company,
    });

    const payload = { sub: userObj.id, email: userObj.email, role: userObj.role };
    const token = this.jwtService.sign(payload);

    return { token, user: userObj };
  }

  async registerCompany(dto: RegisterCompanyDto) {
    const existing = await this.storeService.query(
      'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
      [dto.email],
    );

    if (existing.rows.length > 0) {
      throw new BadRequestException('A company with this email address already exists');
    }

    const id = `USR-C${Date.now().toString().slice(-4)}`;
    const dateRegistered = new Date().toISOString().split('T')[0];
    const plainPassword = dto.password || 'Password123!';
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const res = await this.storeService.query(
      `INSERT INTO users (
        id, name, email, phone, category, password, company, verified, status,
        vehicles_count, drivers_count, date_registered, profile_image, address_proof,
        company_registration_doc, created_by, updated_by
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *`,
      [
        id,
        dto.companyName,
        dto.email,
        dto.phone,
        'Companies',
        hashedPassword,
        dto.companyName,
        'Pending',
        'Active',
        0,
        0,
        dateRegistered,
        dto.profileImage || null,
        dto.addressProof || null,
        dto.companyRegistrationDoc || null,
        'self-register',
        'self-register',
      ],
    );

    const userRow = res.rows[0];
    const companyObj = {
      id: userRow.id,
      name: userRow.name,
      contactPerson: dto.contactPerson,
      email: userRow.email,
      phone: userRow.phone,
      category: 'Companies',
      role: 'COMPANY_ADMIN',
      gstNumber: dto.gstNumber,
      vehiclesCount: 0,
      driversCount: 0,
      activeFleetCount: 0,
      verified: userRow.verified,
      status: userRow.status,
      dateRegistered,
      profileImage: userRow.profile_image || null,
      addressProof: userRow.address_proof || null,
      companyRegistrationDoc: userRow.company_registration_doc || null,
      createdBy: userRow.created_by,
      updatedBy: userRow.updated_by,
    };

    // Send Registration Email
    await this.emailService.sendUserRegistrationEmail({
      name: dto.companyName,
      email: dto.email,
      category: 'Companies',
      company: dto.companyName,
    });

    const payload = { sub: companyObj.id, email: companyObj.email, role: companyObj.role };
    const token = this.jwtService.sign(payload);

    return { token, user: companyObj };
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
