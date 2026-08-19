import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { StoreService } from '../../database/store.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private storeService: StoreService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'fluidlogix_super_secret_jwt_key_2026',
    });
  }

  async validate(payload: any) {
    const user = this.storeService.users.find(
      (u) => u.id === payload.sub || u.email === payload.email,
    );

    if (!user) {
      // Fallback for demo users
      return {
        id: payload.sub || 'usr-01',
        email: payload.email || 'admin@fluidlogix.com',
        name: payload.name || 'Ramesh Teja (Admin)',
        role: payload.role || 'SUPER_ADMIN',
      };
    }

    return user;
  }
}
