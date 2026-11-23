import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthContext } from './auth-context.js';

export const IS_PUBLIC_KEY = 'jobjam:isPublic';
export const AUTH_THROTTLE_KEY = 'jobjam:authThrottle';

export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);

export const AuthThrottle = (): MethodDecorator & ClassDecorator =>
  SetMetadata(AUTH_THROTTLE_KEY, true);

export function getAuthContext(request: Request): AuthContext {
  if (!request.auth)
    throw new Error('Auth context is missing: route is not protected by SessionGuard');
  return request.auth;
}

export const CurrentAuth = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthContext =>
  getAuthContext(ctx.switchToHttp().getRequest<Request>()),
);
