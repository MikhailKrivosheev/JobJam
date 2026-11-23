import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import {
  type AuthResponse,
  loginRequestSchema,
  type LoginRequest,
  registerRequestSchema,
  type RegisterRequest,
  sessionIdParamsSchema,
  type SessionIdParams,
  type SessionsResponse,
} from '@jobjam/shared';
import type { Response } from 'express';
import { ReqMeta } from '../common/request-meta.js';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe.js';
import type { AuthContext, RequestMeta } from './auth-context.js';
import { AuthService, toCurrentUser } from './auth.service.js';
import { AuthThrottle, CurrentAuth, Public } from './decorators.js';
import { SessionService } from './session.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {}

  @Post('register')
  @Public()
  @AuthThrottle()
  async register(
    @Body(new ZodValidationPipe(registerRequestSchema)) body: RegisterRequest,
    @ReqMeta() meta: RequestMeta,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const { user, token, cookieExpiresAt } = await this.auth.register(body, meta);
    this.sessions.setCookie(res, token, cookieExpiresAt);
    return { user };
  }

  @Post('login')
  @Public()
  @AuthThrottle()
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginRequestSchema)) body: LoginRequest,
    @ReqMeta() meta: RequestMeta,
    @Res({ passthrough: true }) res: Response,
  ): Promise<AuthResponse> {
    const { user, token, cookieExpiresAt } = await this.auth.login(body, meta);
    this.sessions.setCookie(res, token, cookieExpiresAt);
    return { user };
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @CurrentAuth() auth: AuthContext,
    @ReqMeta() meta: RequestMeta,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(auth, meta);
    this.sessions.clearCookie(res);
  }

  @Get('me')
  me(@CurrentAuth() auth: AuthContext): AuthResponse {
    return { user: toCurrentUser(auth.user) };
  }

  @Get('sessions')
  async listSessions(@CurrentAuth() auth: AuthContext): Promise<SessionsResponse> {
    return { sessions: await this.sessions.listActive(auth.user.id, auth.session.id) };
  }

  @Delete('sessions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async revokeSession(
    @Param(new ZodValidationPipe(sessionIdParamsSchema)) params: SessionIdParams,
    @CurrentAuth() auth: AuthContext,
    @ReqMeta() meta: RequestMeta,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.revokeSession(auth, params.id, meta);
    if (params.id === auth.session.id) this.sessions.clearCookie(res);
  }
}
