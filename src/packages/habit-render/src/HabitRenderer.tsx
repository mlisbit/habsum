// exclusive-bem-block: habit
import { useCallback, useState, type ComponentType, type ReactNode } from 'react';
import type { Habit } from '@habsum/types/common/habit';
import type { Day } from '@habsum/types/common/day';
import type { HabitPatch } from '@habsum/types/api-responses/habit-patch';
import HabitWidgetRenderer from './_private/HabitWidgetRenderer';
import getHabitRendering from './_private/habit-renderers/getHabitRendering';
import { useToast } from '@habsum/ui/contexts/toast';
import { classBuilder } from '@habsum/ui/utils/class-builder';

type HabitRendererProps = {
  user: string;
  /** Selected calendar day for this widget. */
  viewDate: Day;
  habit: Habit;
  onUpdate: (patch: HabitPatch) => Promise<void>;
  LinkComponent?: ComponentType<{ to: string; className?: string; children: ReactNode }>;
  onNavigate?: (url: string) => void;
  demo?: boolean;
  className?: string;
  widgetsClassName?: string;
};

function usePendingOp({ onError }: { onError: (message: string) => void }) {
  const [pendingOperationCount, setPendingOperationCount] = useState(0);

  const runOp = useCallback(
    async (fn: () => Promise<void>) => {
      setPendingOperationCount((count) => count + 1);
      try {
        await fn();
      } catch (e) {
        onError(e instanceof Error ? e.message : String(e));
      } finally {
        setPendingOperationCount((count) => Math.max(0, count - 1));
      }
    },
    [onError],
  );

  return { pending: pendingOperationCount > 0, runOp };
}

export default function HabitRenderer(props: HabitRendererProps) {
  const {
    user,
    habit,
    viewDate,
    onUpdate,
    LinkComponent,
    onNavigate,
    demo,
    className,
    widgetsClassName,
  } = props;
  const { showToast } = useToast();
  const showUpdateError = useCallback(
    (message: string) => {
      showToast({ type: 'error', message });
    },
    [showToast],
  );
  const { pending, runOp } = usePendingOp({ onError: showUpdateError });
  const updateHabit = useCallback(
    (patch: HabitPatch) => runOp(() => onUpdate(patch)),
    [onUpdate, runOp],
  );
  const habitRendering = getHabitRendering(habit);
  const renderingProps = {
    user,
    viewDate,
    pending,
    LinkComponent,
    onNavigate,
    className: 'habit__header',
    onUpdate: updateHabit,
  };

  return (
    <div
      className={classBuilder(
        {
          'habit--demo': demo,
        },
        ['card card--no-padding habit', className].filter(Boolean).join(' '),
      )}
    >
      {demo
        ? habitRendering.wrappingDemoComponent(renderingProps)
        : habitRendering.wrappingComponent(renderingProps)}
      <HabitWidgetRenderer
        habit={habit}
        viewDate={viewDate}
        className={['habit__widgets', widgetsClassName].filter(Boolean).join(' ')}
        onDeleteSummationEvent={(eventId) =>
          updateHabit({ habit: habit.name, action: 'delete_event', eventId })
        }
      />
    </div>
  );
}
