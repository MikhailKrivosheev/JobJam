import { Body, Controller, Get, Inject, Patch } from '@nestjs/common';
import {
  type Profile,
  updateProfileRequestSchema,
  type UpdateProfileRequest,
} from '@jobjam/shared';
import type { AuthContext, RequestMeta } from '../auth/auth-context.js';
import { CurrentAuth } from '../auth/decorators.js';
import { ReqMeta } from '../common/request-meta.js';
import { ZodValidationPipe } from '../common/validation/zod-validation.pipe.js';
import { ProfileService } from './profile.service.js';

@Controller('me/profile')
export class ProfileController {
  constructor(@Inject(ProfileService) private readonly profiles: ProfileService) {}

  @Get()
  get(@CurrentAuth() auth: AuthContext): Promise<Profile> {
    return this.profiles.get(auth.user.id);
  }

  @Patch()
  update(
    @Body(new ZodValidationPipe(updateProfileRequestSchema)) body: UpdateProfileRequest,
    @CurrentAuth() auth: AuthContext,
    @ReqMeta() meta: RequestMeta,
  ): Promise<Profile> {
    return this.profiles.update(auth.user.id, body, meta);
  }
}
