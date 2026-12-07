import {
  APPLICATION_STATUSES,
  type ApplicationListItem,
  type ApplicationStatus,
} from '@jobjam/shared';

export interface BoardColumn {
  status: ApplicationStatus;
  items: ApplicationListItem[];
}

/** Every status gets a column, in pipeline order; the latest move is on top. */
export function groupByStatus(items: readonly ApplicationListItem[]): BoardColumn[] {
  return APPLICATION_STATUSES.map((status) => ({
    status,
    items: items
      .filter((item) => item.status === status)
      .toSorted(
        (a, b) => b.statusChangedAt.localeCompare(a.statusChangedAt) || a.id.localeCompare(b.id),
      ),
  }));
}
