---
title: Checkbox
description: Record yes, no, or no answer with a checkbox-style habit.
sidebar:
  order: 4
---

A checkbox is handy when you just want to record whether you did something. With both yes and no options configured, clicking cycles through **empty → yes → no → empty**. Empty means you haven't recorded an answer; no is an answer you've recorded.

In YAML, this is a `single_select` habit with `theme: checkbox`.

## Preview

![A Take Multivitamin habit with an empty checkbox beside its name.](./images/checkbox-placeholder.png)

## YAML config

```yaml
# version: 1
habits:
  Take Multivitamin:
    type: single_select
    theme: checkbox
    options:
      - label: 'yes'
        sentiment: positive
      - label: 'no'
        sentiment: negative
    data_visualization:
      heatmap: {}
    insights: [current_streak, longest_streak]
    streak_options:
      frequency: 7d
```

This shows the habit every day. Yes counts toward the daily streak, and no doesn't. You can rename the labels to something like "Done" and "Skipped"; the sentiments decide what the checkbox states mean.

For the `# version` comment, `habits` block, and habit names, see the [overview](../overview/#how-the-yaml-fits-together).

## What each setting does

| Name                         | What it does                                                                                                                              | If you leave it out                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `type`                       | Set this to `single_select`. `checkbox` is the theme, not a YAML habit type.                                                              | Defaults to summation, so keep it here.            |
| `theme`                      | Set this to `checkbox` to use the checkbox control.                                                                                       | Regular single-select buttons.                     |
| `options`                    | Use one positive option, or two options with one positive and one negative.                                                               | No compatible checkbox choices.                    |
| `options[].label`            | The stored answer and the text shown when you hover over a recorded answer. Labels must be non-empty strings and unique within the habit. | Required for each option object.                   |
| `options[].sentiment`        | `positive` is the checked state; `negative` is the crossed state. Positive answers count toward streaks.                                  | `positive`, so set the negative option explicitly. |
| `repeat`                     | Optional list of weekdays the habit appears. Use lowercase day names.                                                                     | Every day.                                         |
| `data_visualization`         | Holds the optional heatmap setting.                                                                                                       | No heatmap.                                        |
| `data_visualization.heatmap` | Set this to `{}` to show recorded answers in a heatmap.                                                                                   | No heatmap.                                        |
| `insights`                   | Choose `current_streak`, `longest_streak`, or both.                                                                                       | No insight stats.                                  |
| `streak_options`             | Holds the streak target. Required if you enable a streak insight.                                                                         | No streak target configured.                       |
| `streak_options.frequency`   | Target days per week: `1d` through `7d`. For example, `3d` means three successful days per week, while `7d` uses a daily streak.          | `7d` when `streak_options` is present.             |

You can leave out the heatmap, insights, and streak settings if you just want a checkbox. Like other single-select habits, checkboxes don't show a numeric bar graph or an average insight.

## Done or empty

If you only need to mark something done, use a single option with `sentiment: positive`. The checkbox will switch between checked and empty.

The checkbox layout needs either that single positive option or one positive and one negative option. Other combinations fall back to regular choice buttons. For example, `options: ['yes', 'no']` makes both options positive by default, so use the explicit sentiments shown above for a yes/no checkbox.
