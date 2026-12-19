import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

/**
 * Lightweight CSRF defense for cookie-authenticated endpoints.
 * Validates the browser Origin header against configured CORS_ORIGIN entries.
 * Requests without an Origin header (e.g. non-browser dev tools) are allowed.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const originHeader = request.headers.origin;

    if (!originHeader || typeof originHeader !== 'string') {
      return true;
    }

    const normalizedOrigin = originHeader.trim().replace(/\/+$/, '');
    if (!normalizedOrigin) {
      return true;
    }

    const rawAllowed = this.config.get<string>(
      'CORS_ORIGIN',
      'http://localhost:3001',
    );
    const allowedOrigins = rawAllowed
      .split(',')
      .map((entry) => entry.trim().replace(/\/+$/, ''))
      .filter(Boolean);

    if (!allowedOrigins.includes(normalizedOrigin)) {
      throw new ForbiddenException('Invalid request origin');
    }

    return true;
  }
}
