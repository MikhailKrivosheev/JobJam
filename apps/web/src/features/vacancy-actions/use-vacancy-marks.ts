'use client';

import {
  applyVacancyUserStateUpdate,
  type VacancyListItem,
  type VacancyListTab,
  type VacancyUserStateUpdate,
} from '@jobjam/shared';
import { useTranslations } from 'next-intl';
import { useVacancyAction } from '@/entities/vacancy/api/queries';
import { belongsToTab } from '@/entities/vacancy/model/page-cache';
import { toast } from '@/shared/ui/toaster';

export interface LeaveOptions {
  /** The list tab the control sits in; a mark that moves the card out of it calls `onLeave`. */
  tab?: VacancyListTab;
  onLeave?: () => void;
  /** A mark failed: a card that left the tab is back. */
  onStay?: () => void;
}

export function useVacancyMarks(
  vacancy: Pick<VacancyListItem, 'id' | 'userState'>,
  { tab, onLeave, onStay }: LeaveOptions = {},
) {
  const t = useTranslations('vacancy.actions');
  const action = useVacancyAction(vacancy.id, { onFailed: onStay });
  const state = vacancy.userState;

  function run(update: VacancyUserStateUpdate) {
    // Called before the optimistic update removes the card, while its neighbours are still known.
    if (tab && onLeave && !belongsToTab(applyVacancyUserStateUpdate(state, update), tab)) {
      onLeave();
    }
    action.mutate(update);
  }

  return {
    toggleSaved() {
      const saved = !state.saved;
      run({ saved });
      // Saving also changes the applications board: both directions say so and can be undone.
      toast(saved ? t('savedToast') : t('unsavedToast'), {
        action: {
          label: t('undo'),
          onClick: () => {
            action.mutate({ saved: !saved });
          },
        },
      });
    },
    toggleInteresting() {
      run({ interesting: !state.interesting });
    },
    toggleIgnored() {
      if (state.ignored) {
        run({ ignored: false });
        return;
      }
      run({ ignored: true });
      // Shown right away: the card leaves the list optimistically and unmounts before success.
      toast(state.saved ? t('ignoredSavedToast') : t('ignoredToast'), {
        action: {
          label: t('undo'),
          onClick: () => {
            action.mutate({ ignored: false, saved: state.saved });
          },
        },
      });
    },
  };
}
