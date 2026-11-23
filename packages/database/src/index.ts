import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from './generated/prisma/client.js';

export * from './generated/prisma/client.js';

export interface CreatePrismaClientOptions {
  logQueries?: boolean;
}

export function createPrismaClient(
  connectionString: string,
  options: CreatePrismaClientOptions = {},
): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: options.logQueries ? ['query', 'warn', 'error'] : ['warn', 'error'],
  });
}

// Query user-owned rows by id AND owner, so a foreign id behaves like a missing row (404).
export function ownedBy<TId extends string>(userId: string, id: TId): { id: TId; userId: string } {
  return { id, userId };
}

export const PrismaErrorCode = {
  UniqueConstraint: 'P2002',
  RecordNotFound: 'P2025',
} as const;

export function isPrismaKnownError(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError;
}
