// exclusive-bem-block: config-habit-option-card
import { useId, type PointerEvent } from 'react';
import type { SingleSelectOption } from '@habsum/types/common/habit';
import { Button } from '@habsum/ui/components/Button';
import { EditablePill } from '@habsum/ui/components/Pill';
import { InfoText } from '@habsum/ui/components/InfoText';

type ConfigHabitOptionCardProps = {
  option: SingleSelectOption;
  optionNumber: number;
  error?: string | null;
  onChange: (option: SingleSelectOption) => void;
  onRemove: () => void;
  onClearError?: () => void;
  onReorderPointerDown: (event: PointerEvent<HTMLButtonElement>) => void;
  onMove: (offset: -1 | 1) => void;
  isDragging?: boolean;
  canReorder?: boolean;
};

export function ConfigHabitOptionCard({
  option,
  optionNumber,
  error,
  onChange,
  onRemove,
  onClearError,
  onReorderPointerDown,
  onMove,
  isDragging = false,
  canReorder = true,
}: ConfigHabitOptionCardProps) {
  const errorId = useId();
  const { label, sentiment } = option;
  const optionName = label || `option ${optionNumber}`;

  return (
    <div
      className="config-habit-option-card"
      role="listitem"
      data-option-index={optionNumber - 1}
      data-reorder-dragging={isDragging ? '' : undefined}
    >
      <div className="config-habit-option-card__controls">
        <Button
          type="tertiary"
          size="small"
          icon="grip-horizontal"
          className="config-habit-option-card__drag-handle"
          data-reorder-handle
          aria-label={`Reorder ${optionName}`}
          title="Drag to reorder or use the up and down arrow keys"
          disabled={!canReorder}
          onPointerDown={onReorderPointerDown}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            onMove(event.key === 'ArrowUp' ? -1 : 1);
          }}
        />
        <EditablePill
          value={label}
          allowEmpty
          size="small"
          className="config-habit-option-card__label"
          aria-label={`Edit option ${optionNumber}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onDraftChange={error ? onClearError : undefined}
          onSubmit={(next) => onChange({ ...option, label: next.trim() })}
        />
        <select
          className="config-habit-option-card__sentiment text-b-s"
          aria-label={`Sentiment for ${optionName}`}
          value={sentiment}
          onChange={(event) =>
            onChange({
              ...option,
              sentiment: event.target.value === 'negative' ? 'negative' : 'positive',
            })
          }
        >
          <option value="positive">Positive</option>
          <option value="negative">Negative</option>
        </select>
        <Button
          type="tertiary"
          size="small"
          icon="close"
          aria-label={`Remove ${optionName}`}
          onClick={onRemove}
        />
      </div>
      {error ? (
        <InfoText
          id={errorId}
          role="alert"
          variant="error"
          size="small"
          className="config-habit-option-card__error"
        >
          {error}
        </InfoText>
      ) : null}
    </div>
  );
}
