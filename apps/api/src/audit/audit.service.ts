import { Inject, Injectable } from '@nestjs/common';
import { type Prisma, PrismaClient } from '@jobjam/database';
import type { AuditAction } from '@jobjam/shared';
import type { RequestMeta } from '../auth/auth-context.js';

export interface AuditEntry {
  action: AuditAction;
  userId: string | null;
  meta: RequestMeta;
  metadata?: Prisma.InputJsonObject;
}

@Injectable()
export class AuditService {
  constructor(@Inject(PrismaClient) private readonly prisma: PrismaClient) {}

  async record(entry: AuditEntry, tx: Prisma.TransactionClient = this.prisma): Promise<void> {
    await tx.auditLog.create({
      data: {
        action: entry.action,
        userId: entry.userId,
        ip: entry.meta.ip,
        userAgent: entry.meta.userAgent,
        ...(entry.metadata ? { metadata: entry.metadata } : {}),
      },
    });
  }
}
