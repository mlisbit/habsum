// exclusive-bem-block: config-habit-option-cards
import { useRef, useState, type PointerEvent } from 'react';
import type { SingleSelectOption } from '@habsum/types/common/habit';
import { Button } from '@habsum/ui/components/Button';
import { getSingleSelectOptionErrors } from '~/utils/configHabitDraft';
import { ConfigHabitOptionCard } from './ConfigHabitOptionCard';

type ConfigHabitOptionCardsProps = {
  options: SingleSelectOption[];
  onChange: (options: SingleSelectOption[]) => void;
  errors?: readonly (string | null)[];
  onErrorsChange?: (errors: readonly (string | null)[]) => void;
};

export function ConfigHabitOptionCards({
  options,
  onChange,
  errors = [],
  onErrorsChange,
}: ConfigHabitOptionCardsProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const optionIds = useRef(new WeakMap<SingleSelectOption, number>());
  const nextOptionId = useRef(0);
  const reorderSession = useRef<{
    fromIndex: number;
    pointerId: number;
    handle: HTMLButtonElement;
  } | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dropIndicatorTop, setDropIndicatorTop] = useState<number | null>(null);

  const getOptionId = (option: SingleSelectOption) => {
    let id = optionIds.current.get(option);
    if (id === undefined) {
      id = nextOptionId.current++;
      optionIds.current.set(option, id);
    }
    return id;
  };

  const changeOptions = (
    nextOptions: SingleSelectOption[],
    previousErrors: readonly (string | null)[],
  ) => {
    onChange(nextOptions);
    const remainingErrors = getSingleSelectOptionErrors(nextOptions);
    onErrorsChange?.(
      previousErrors.map((error, index) => (remainingErrors[index] != null ? error : null)),
    );
  };

  const removeOption = (index: number) => {
    changeOptions(
      options.filter((_, optionIndex) => optionIndex !== index),
      errors.filter((_, optionIndex) => optionIndex !== index),
    );
  };

  const clearOptionError = (index: number) => {
    if (errors[index] == null) return;
    onErrorsChange?.(errors.map((error, optionIndex) => (optionIndex === index ? null : error)));
  };

  const updateOption = (index: number, next: SingleSelectOption) => {
    optionIds.current.set(next, getOptionId(options[index]));
    changeOptions(
      options.map((option, optionIndex) => (optionIndex === index ? next : option)),
      errors.map((error, optionIndex) => (optionIndex === index ? null : error)),
    );
  };

  const moveOption = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= options.length || fromIndex === toIndex) return;
    const order = options.map((_, index) => index);
    const [movedIndex] = order.splice(fromIndex, 1);
    order.splice(toIndex, 0, movedIndex);
    changeOptions(
      order.map((index) => options[index]),
      order.map((index) => errors[index] ?? null),
    );
    requestAnimationFrame(() => {
      listRef.current
        ?.querySelector<HTMLButtonElement>(`[data-option-index="${toIndex}"] [data-reorder-handle]`)
        ?.focus();
    });
  };

  const getInsertIndex = (clientY: number) => {
    const cards = listRef.current?.querySelectorAll<HTMLElement>('[data-option-index]');
    if (!cards) return options.length;
    for (let index = 0; index < cards.length; index++) {
      const rect = cards[index].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) return index;
    }
    return options.length;
  };

  const cancelReorder = () => {
    const session = reorderSession.current;
    reorderSession.current = null;
    setDraggingIndex(null);
    setDropIndicatorTop(null);
    if (session?.handle.hasPointerCapture(session.pointerId)) {
      session.handle.releasePointerCapture(session.pointerId);
    }
  };

  const startReorder = (index: number, event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || options.length < 2) return;
    event.preventDefault();
    cancelReorder();
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    reorderSession.current = {
      fromIndex: index,
      pointerId: event.pointerId,
      handle: event.currentTarget,
    };
    setDraggingIndex(index);
  };

  const updateReorder = (event: PointerEvent<HTMLDivElement>) => {
    const session = reorderSession.current;
    if (!session || session.pointerId !== event.pointerId) return;
    const nextInsert = getInsertIndex(event.clientY);
    if (nextInsert === session.fromIndex || nextInsert === session.fromIndex + 1) {
      setDropIndicatorTop(null);
      return;
    }
    const list = listRef.current;
    const cards = list?.querySelectorAll<HTMLElement>('[data-option-index]');
    if (!list || !cards?.length) return;
    const next = cards[nextInsert]?.getBoundingClientRect();
    const previous = cards[nextInsert - 1]?.getBoundingClientRect();
    const clientY =
      next && previous ? (previous.bottom + next.top) / 2 : (next?.top ?? previous!.bottom);
    setDropIndicatorTop(clientY - list.getBoundingClientRect().top + list.scrollTop);
  };

  const finishReorder = (event: PointerEvent<HTMLDivElement>) => {
    const session = reorderSession.current;
    if (!session || session.pointerId !== event.pointerId) return;
    const nextInsert = getInsertIndex(event.clientY);
    cancelReorder();
    moveOption(session.fromIndex, nextInsert > session.fromIndex ? nextInsert - 1 : nextInsert);
  };

  return (
    <div
      ref={listRef}
      className="config-habit-option-cards"
      role="list"
      data-reordering={draggingIndex != null ? '' : undefined}
      onPointerMove={updateReorder}
      onPointerUp={finishReorder}
      onPointerCancel={cancelReorder}
      onLostPointerCapture={cancelReorder}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !reorderSession.current) return;
        event.preventDefault();
        event.stopPropagation();
        cancelReorder();
      }}
    >
      {options.map((option, index) => (
        <ConfigHabitOptionCard
          key={getOptionId(option)}
          option={option}
          optionNumber={index + 1}
          error={errors[index]}
          onChange={(next) => updateOption(index, next)}
          onRemove={() => removeOption(index)}
          onClearError={() => clearOptionError(index)}
          onReorderPointerDown={(event) => startReorder(index, event)}
          onMove={(offset) => moveOption(index, index + offset)}
          isDragging={draggingIndex === index}
          canReorder={options.length > 1}
        />
      ))}
      {dropIndicatorTop != null ? (
        <div
          className="config-habit-option-cards__drop-indicator"
          style={{ top: dropIndicatorTop }}
          aria-hidden
        />
      ) : null}
      <Button
        type="secondary"
        size="small"
        icon="plus"
        text="Add"
        className="config-habit-option-cards__add"
        onClick={() => onChange([...options, { label: '', sentiment: 'positive' }])}
      />
    </div>
  );
}
