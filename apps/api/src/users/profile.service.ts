import { Inject, Injectable } from '@nestjs/common';
import { PrismaClient } from '@jobjam/database';
import type { Profile, UpdateProfileRequest } from '@jobjam/shared';
import { AuditService } from '../audit/audit.service.js';
import type { RequestMeta } from '../auth/auth-context.js';
import { AppException } from '../common/errors/app.exception.js';

const blankToNull = (value: string | null): string | null => (value === '' ? null : value);

@Injectable()
export class ProfileService {
  constructor(
    @Inject(PrismaClient) private readonly prisma: PrismaClient,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async get(userId: string): Promise<Profile> {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { profile: true },
    });
    if (!user) throw AppException.notFound();
    const { profile } = user;
    const updatedAt =
      profile && profile.updatedAt > user.updatedAt ? profile.updatedAt : user.updatedAt;
    return {
      userId: user.id,
      email: user.email,
      name: profile?.fullName ?? null,
      headline: profile?.headline ?? null,
      location: profile?.location ?? null,
      about: profile?.about ?? null,
      locale: user.locale,
      timezone: user.timezone,
      updatedAt: updatedAt.toISOString(),
    };
  }

  async update(userId: string, input: UpdateProfileRequest, meta: RequestMeta): Promise<Profile> {
    const profileData = {
      ...(input.name !== undefined ? { fullName: input.name } : {}),
      ...(input.headline !== undefined ? { headline: blankToNull(input.headline) } : {}),
      ...(input.location !== undefined ? { location: blankToNull(input.location) } : {}),
      ...(input.about !== undefined ? { about: blankToNull(input.about) } : {}),
    };
    const userData = {
      ...(input.locale !== undefined ? { locale: input.locale } : {}),
      ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
    };

    await this.prisma.$transaction(async (tx) => {
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: userId }, data: userData });
      }
      if (Object.keys(profileData).length > 0) {
        await tx.userProfile.upsert({
          where: { userId },
          create: { userId, ...profileData },
          update: { ...profileData, version: { increment: 1 } },
        });
      }
      await this.audit.record(
        {
          action: 'profile.updated',
          userId,
          meta,
          // Field names only: profile values are personal data and stay out of the audit log.
          metadata: { fields: Object.keys({ ...profileData, ...userData }) },
        },
        tx,
      );
    });
    return this.get(userId);
  }
}
