import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { DEFAULT_ACCESS_TOKEN_TTL } from './auth.constants.js';
import { AuthGuard } from './guards/auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { TenantScopeService } from './tenant-scope.service.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_ACCESS_SECRET');
        if (!secret || secret.trim().length < 16) {
          throw new Error(
            'JWT_ACCESS_SECRET must be set in environment variables (minimum 16 characters)',
          );
        }
        return {
          secret,
          signOptions: {
            expiresIn: config.get<string>(
              'JWT_ACCESS_EXPIRES_IN',
              DEFAULT_ACCESS_TOKEN_TTL,
            ) as `${number}${'s' | 'm' | 'h' | 'd'}`,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, TenantScopeService, AuthGuard, RolesGuard],
  exports: [AuthService, TenantScopeService, AuthGuard, RolesGuard, JwtModule],
})
export class AuthModule {}
