import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { AppException } from '../common/errors/app.exception.js';
import { IS_PUBLIC_KEY } from './decorators.js';
import { SessionService } from './session.service.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const cookies = request.cookies as Record<string, unknown> | undefined;
    const token = cookies?.[this.sessions.cookieName];
    if (typeof token !== 'string' || token.length === 0) throw AppException.unauthenticated();

    const auth = await this.sessions.authenticate(token);
    if (!auth) {
      this.sessions.clearCookie(http.getResponse<Response>());
      throw AppException.unauthenticated();
    }

    // No Set-Cookie here: the cookie already lives until the absolute session deadline.
    await this.sessions.touch(auth.session);
    request.auth = auth;
    return true;
  }
}
