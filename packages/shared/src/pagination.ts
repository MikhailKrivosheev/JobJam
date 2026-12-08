import { z } from 'zod';

export const cursorSchema = z.string().min(1).max(512);

export function cursorPageSchema<TItem extends z.ZodType>(item: TItem) {
  return z.object({
    items: z.array(item),
    nextCursor: cursorSchema.nullable(),
    total: z.number().int().nonnegative(),
  });
}
