import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import type {
  AuthTokenResponse,
  AuthenticatedUser,
  PublicUserProfile,
} from './auth.types.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { Public } from './decorators/public.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterOrganizerDto } from './dto/register-organizer.dto.js';
import { RegisterPlayerDto } from './dto/register-player.dto.js';
import { RegisterTeamManagerDto } from './dto/register-team-manager.dto.js';
import { OriginGuard } from './guards/origin.guard.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokenResponse> {
    const result = await this.authService.login(dto, {
      userAgent: request.headers['user-agent'],
    });

    response.cookie(
      this.authService.getRefreshCookieName(),
      result.refreshToken,
      this.authService.getRefreshCookieOptions(result.refreshExpiresAt),
    );

    return result.response;
  }

  @Public()
  @UseGuards(OriginGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthTokenResponse> {
    const cookieName = this.authService.getRefreshCookieName();
    const cookies = (request.cookies ?? {}) as Record<string, string | undefined>;
    const rawRefreshToken = cookies[cookieName];

    try {
      const result = await this.authService.refresh(rawRefreshToken, {
        userAgent: request.headers['user-agent'],
      });

      response.cookie(
        cookieName,
        result.refreshToken,
        this.authService.getRefreshCookieOptions(result.refreshExpiresAt),
      );

      return result.response;
    } catch (error) {
      response.clearCookie(cookieName, this.authService.getRefreshCookieOptions());
      throw error;
    }
  }

  @Public()
  @UseGuards(OriginGuard)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ message: string }> {
    const cookieName = this.authService.getRefreshCookieName();
    const cookies = (request.cookies ?? {}) as Record<string, string | undefined>;
    const rawRefreshToken = cookies[cookieName];

    await this.authService.logout(rawRefreshToken);
    response.clearCookie(cookieName, this.authService.getRefreshCookieOptions());

    return { message: 'Signed out successfully' };
  }

  @Get('me')
  getMe(@CurrentUser() user: AuthenticatedUser): PublicUserProfile {
    return this.authService.getMe(user);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register/team-manager')
  @HttpCode(HttpStatus.CREATED)
  registerTeamManager(@Body() dto: RegisterTeamManagerDto) {
    return this.authService.registerTeamManager(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register/player')
  @HttpCode(HttpStatus.CREATED)
  registerPlayer(@Body() dto: RegisterPlayerDto) {
    return this.authService.registerPlayer(dto);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register/organizer')
  @HttpCode(HttpStatus.CREATED)
  registerOrganizer(@Body() dto: RegisterOrganizerDto) {
    return this.authService.registerOrganizer(dto);
  }
}
