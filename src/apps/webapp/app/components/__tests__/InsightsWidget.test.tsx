import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ConfigHabitDraft, UserConfigJsonHabit } from '~/api.client';
import { ModalProvider } from '@habsum/ui/contexts/modal';
import { ConfigModalRenderer } from '../config-components/renderers/ConfigModalRenderer';
import { draftFromHabit } from '~/utils/configHabitDraft';

const habit: UserConfigJsonHabit = {
  name: 'Read',
  type: 'single_select',
  goal: null,
  options: [
    { label: 'yes', sentiment: 'positive' },
    { label: 'no', sentiment: 'negative' },
  ],
  insights: ['current_streak'],
  streak_options: { frequency: '7d' },
};

function renderConfigModal(initialDraft: ConfigHabitDraft = draftFromHabit(habit)) {
  const onDoneClick = vi.fn();
  render(
    <ModalProvider>
      <ConfigModalRenderer
        habit={habit}
        initialDraft={initialDraft}
        onDoneClick={onDoneClick}
        onRemoveClick={vi.fn()}
        onCancel={vi.fn()}
      />
    </ModalProvider>,
  );
  return onDoneClick;
}

afterEach(cleanup);

describe('checkbox theme settings', () => {
  it.each([
    { sentiments: ['positive', 'negative'], show: true },
    { sentiments: ['negative', 'positive'], show: true },
    { sentiments: ['positive', 'positive'], show: false },
    { sentiments: ['negative', 'negative'], show: false },
    { sentiments: ['positive'], show: true },
    { sentiments: ['negative'], show: false },
    { sentiments: [], show: false },
    { sentiments: ['positive', 'negative', 'positive'], show: false },
  ] as const)(
    'offers the theme based on sentiments, not labels: $sentiments',
    ({ sentiments, show }) => {
      renderConfigModal({
        ...draftFromHabit(habit),
        options: sentiments.map((sentiment, index) => ({ label: `Choice ${index}`, sentiment })),
      });
      expect(screen.queryByRole('checkbox', { name: 'Show as checkbox' }) != null).toBe(show);
    },
  );

  it('saves the checkbox theme for a single positive option', () => {
    const options: ConfigHabitDraft['options'] = [{ label: 'Finished', sentiment: 'positive' }];
    const onDoneClick = renderConfigModal({ ...draftFromHabit(habit), options });

    fireEvent.click(screen.getByRole('checkbox', { name: 'Show as checkbox' }));
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    expect(onDoneClick).toHaveBeenCalledWith(
      'Read',
      expect.objectContaining({ options, theme: 'checkbox' }),
    );
  });

  it('keeps a configured theme when editing options makes them incompatible', () => {
    const onDoneClick = renderConfigModal({ ...draftFromHabit(habit), theme: 'checkbox' });
    fireEvent.change(screen.getByRole('combobox', { name: 'Sentiment for no' }), {
      target: { value: 'positive' },
    });
    expect(
      (screen.getByRole('checkbox', { name: 'Show as checkbox' }) as HTMLInputElement).checked,
    ).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onDoneClick).toHaveBeenCalledWith(
      'Read',
      expect.objectContaining({ theme: 'checkbox' }),
    );
  });

  it('lets an incompatible configured theme be unchecked, then hides the option', () => {
    const onDoneClick = renderConfigModal({
      ...draftFromHabit(habit),
      theme: 'checkbox',
      options: [
        { label: 'A bit', sentiment: 'positive' },
        { label: 'A lot', sentiment: 'positive' },
      ],
    });
    const checkbox = screen.getByRole('checkbox', { name: 'Show as checkbox' });
    expect((checkbox as HTMLInputElement).checked).toBe(true);
    fireEvent.click(checkbox);
    expect(screen.queryByRole('checkbox', { name: 'Show as checkbox' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onDoneClick).toHaveBeenCalledWith('Read', expect.objectContaining({ theme: '' }));
  });
});

describe('habit insights settings', () => {
  it('edits sentiment on each option card and preserves it when renamed', () => {
    const onDoneClick = renderConfigModal();
    fireEvent.change(screen.getByRole('combobox', { name: 'Sentiment for yes' }), {
      target: { value: 'negative' },
    });
    fireEvent.click(screen.getByText('yes', { selector: '.pill__label' }));
    const input = screen.getByDisplayValue('yes');
    fireEvent.change(input, { target: { value: 'Read' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onDoneClick).toHaveBeenCalledWith(
      'Read',
      expect.objectContaining({
        options: [
          { label: 'Read', sentiment: 'negative' },
          { label: 'no', sentiment: 'negative' },
        ],
      }),
    );
  });

  it('adds blank positive rows immediately and keeps Add available', () => {
    const onDoneClick = renderConfigModal();
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByLabelText('Edit option 3').textContent).toBe('');
    expect(screen.getByLabelText('Edit option 4').textContent).toBe('');
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add option' })).toBeNull();
    expect(screen.queryByPlaceholderText('New option')).toBeNull();
    expect(
      (screen.getByRole('combobox', { name: 'Sentiment for option 3' }) as HTMLSelectElement).value,
    ).toBe('positive');

    fireEvent.change(screen.getByRole('combobox', { name: 'Sentiment for option 4' }), {
      target: { value: 'negative' },
    });
    fireEvent.click(screen.getByLabelText('Edit option 3'));
    const input = screen.getByRole('textbox', { name: '' });
    fireEvent.change(input, { target: { value: 'A bit' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.click(screen.getByLabelText('Edit option 4'));
    const secondInput = screen.getByRole('textbox', { name: '' });
    fireEvent.change(secondInput, { target: { value: 'Too much' } });
    fireEvent.keyDown(secondInput, { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onDoneClick).toHaveBeenCalledWith(
      'Read',
      expect.objectContaining({
        options: [
          ...habit.options!,
          { label: 'A bit', sentiment: 'positive' },
          { label: 'Too much', sentiment: 'negative' },
        ],
      }),
    );
  });

  it('lets duplicate edits lose focus and validates the last matching row on save', async () => {
    const user = userEvent.setup();
    const onDoneClick = renderConfigModal({
      ...draftFromHabit(habit),
      options: [...(habit.options ?? []), { label: 'Sometimes', sentiment: 'positive' }],
    });
    const nameInput = screen.getByRole('textbox', { name: 'Name' });

    await user.click(screen.getByLabelText('Edit option 2'));
    let input = screen.getByDisplayValue('no');
    await user.clear(input);
    await user.type(input, 'yes');
    await user.click(nameInput);

    expect(document.activeElement).toBe(nameInput);
    expect(screen.queryByRole('textbox', { name: '' })).toBeNull();
    expect(screen.getByLabelText('Edit option 2').textContent).toBe('yes');
    expect(screen.queryByRole('alert')).toBeNull();

    await user.click(screen.getByLabelText('Edit option 3'));
    input = screen.getByDisplayValue('Sometimes');
    await user.clear(input);
    await user.type(input, 'yes');
    await user.click(screen.getByRole('button', { name: 'Done' }));

    expect(onDoneClick).not.toHaveBeenCalled();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    const rows = screen.getAllByRole('listitem');
    expect(within(rows[0]).queryByRole('alert')).toBeNull();
    expect(within(rows[1]).queryByRole('alert')).toBeNull();
    expect(within(rows[2]).getByRole('alert').textContent).toBe('Option "yes" already exists.');
    expect(screen.getByLabelText('Edit option 3').getAttribute('aria-invalid')).toBe('true');

    await user.click(within(rows[1]).getByRole('button', { name: 'Remove yes' }));
    await user.click(screen.getByLabelText('Edit option 2'));
    input = screen.getByRole('textbox', { name: '' });
    await user.clear(input);
    await user.type(input, 'Sometimes');
    await user.click(nameInput);

    expect(screen.queryByRole('alert')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(onDoneClick).toHaveBeenCalledWith(
      'Read',
      expect.objectContaining({
        options: [
          { label: 'yes', sentiment: 'positive' },
          { label: 'Sometimes', sentiment: 'positive' },
        ],
      }),
    );
  });

  it.each(['', '   '])(
    'keeps a cleared option blank on blur and validates it on save (%j)',
    async (replacement) => {
      const user = userEvent.setup();
      const onDoneClick = renderConfigModal();
      const nameInput = screen.getByRole('textbox', { name: 'Name' });

      await user.click(screen.getByLabelText('Edit option 2'));
      const input = screen.getByDisplayValue('no');
      await user.clear(input);
      if (replacement) await user.type(input, replacement);
      await user.click(nameInput);

      expect(document.activeElement).toBe(nameInput);
      expect(screen.getByLabelText('Edit option 2').textContent).toBe('');
      expect(screen.queryByRole('alert')).toBeNull();
      expect(
        (screen.getByRole('combobox', { name: 'Sentiment for option 2' }) as HTMLSelectElement)
          .value,
      ).toBe('negative');

      await user.click(screen.getByRole('button', { name: 'Done' }));

      expect(onDoneClick).not.toHaveBeenCalled();
      const rows = screen.getAllByRole('listitem');
      expect(within(rows[1]).getByRole('alert').textContent).toBe('Enter an option value.');

      await user.click(screen.getByLabelText('Edit option 2'));
      await user.type(screen.getByRole('textbox', { name: '' }), 'Never');
      await user.click(nameInput);
      expect(screen.queryByRole('alert')).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Done' }));
      expect(onDoneClick).toHaveBeenCalledWith(
        'Read',
        expect.objectContaining({
          options: [
            { label: 'yes', sentiment: 'positive' },
            { label: 'Never', sentiment: 'negative' },
          ],
        }),
      );
    },
  );

  it('shows the three insight options and streak-options CTA', () => {
    renderConfigModal();

    expect(screen.getByText('Insights')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Average' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Longest streak' })).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Current streak' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Streak Options' })).toBeTruthy();
    expect(
      screen.queryByText('Streak', { selector: '.config-habit-modal__label > span' }),
    ).toBeNull();
  });

  it('opens streak options and returns to the habit editor with the back button', () => {
    renderConfigModal();

    fireEvent.click(screen.getByRole('button', { name: 'Streak Options' }));

    expect(screen.getByRole('heading', { name: 'Streak options for "Read"' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: 'Sentiment for yes' })).toBeNull();
    expect(screen.queryByText('Values that count toward maintaining a streak.')).toBeNull();
    expect(screen.getByRole('combobox', { name: 'Frequency' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByRole('heading', { name: 'Editing "Read"' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Streak Options' })).toBeTruthy();
  });
});

describe('summation habit settings layout', () => {
  it('uses the same single-column field layout as single-select habits', () => {
    const summationHabit: UserConfigJsonHabit = {
      name: 'Push ups',
      type: 'summation',
      goal: 100,
      summationOptions: { manualInput: true, increments: [1, 10] },
    };

    render(
      <ModalProvider>
        <ConfigModalRenderer
          habit={summationHabit}
          initialDraft={draftFromHabit(summationHabit)}
          onDoneClick={vi.fn()}
          onRemoveClick={vi.fn()}
          onCancel={vi.fn()}
        />
      </ModalProvider>,
    );

    const goalRow = screen.getByPlaceholderText('No goal').closest('.config-habit-modal__field');
    const quickAddRow = screen.getByText('Quick add options').closest('.config-habit-modal__field');

    expect(document.querySelector('.config-habit-modal__field-row')).toBeNull();
    expect(goalRow).not.toBeNull();
    expect(quickAddRow).not.toBeNull();
    expect(goalRow).not.toBe(quickAddRow);
    expect(screen.getByText('Repeat').closest('.config-habit-modal__field')).not.toBeNull();
  });
});

describe('text habit settings', () => {
  it('shows repeat and reset configuration without visualization or streak options', () => {
    const textHabit: UserConfigJsonHabit = {
      name: 'Journal',
      type: 'text',
      goal: null,
      reset: ['saturday'],
    };

    render(
      <ModalProvider>
        <ConfigModalRenderer
          habit={textHabit}
          initialDraft={draftFromHabit(textHabit)}
          onDoneClick={vi.fn()}
          onRemoveClick={vi.fn()}
          onCancel={vi.fn()}
        />
      </ModalProvider>,
    );

    expect(screen.getByText('Repeat')).toBeTruthy();
    const resetField = screen.getByText('Reset').closest('.config-habit-modal__field');
    expect(resetField).not.toBeNull();
    expect(resetField?.querySelector('button')?.textContent).toContain('Sat');
    expect(screen.queryByText('Data Visualization')).toBeNull();
    expect(screen.queryByText('Insights')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Streak Options' })).toBeNull();
  });
});
