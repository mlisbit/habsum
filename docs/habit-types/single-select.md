---
title: Single select
description: Record one choice per day and use option sentiments for heatmaps and streaks.
sidebar:
  order: 3
---

Use single select when a number doesn't quite fit and you'd rather pick an answer. Things like how much you read, how a practice session went, or which activity you did.

You can choose one option per day. Picking another replaces that day's selection, and clicking the selected option again clears it.

## Preview

![A single-select reading habit with None, A bit, and A lot buttons.](./images/single-select-placeholder.png)

## YAML config

```yaml
# version: 1
habits:
  Reading:
    type: single_select
    options:
      - label: None
        sentiment: negative
      - label: A bit
        sentiment: positive
      - label: A lot
        sentiment: positive
    repeat: [monday, tuesday, wednesday, thursday, friday]
    data_visualization:
      heatmap: {}
    insights: [current_streak, longest_streak]
    streak_options:
      frequency: 5d
```

This shows Reading on weekdays. Choosing either "A bit" or "A lot" counts as a successful day. "None" is a recorded negative answer. The streak target is five successful days per week.

For the `# version` comment, `habits` block, and habit names, see the [overview](../overview/#how-the-yaml-fits-together).

## What each setting does

| Name                         | What it does                                                                                                 | If you leave it out                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `type`                       | Set this to `single_select`.                                                                                 | Defaults to summation, so keep it here. |
| `options`                    | The choices shown as buttons, in the order you list them. Add at least one choice.                           | No choices to select.                   |
| `options[].label`            | The text on a choice's button. Labels must be non-empty strings and unique within this habit.                | Required for each option object.        |
| `options[].sentiment`        | `positive` counts as a successful day; `negative` doesn't. Also controls how the selection is colored.       | `positive`.                             |
| `repeat`                     | The weekdays the habit appears. Use lowercase day names.                                                     | Every day.                              |
| `data_visualization`         | Holds the optional heatmap setting.                                                                          | No heatmap.                             |
| `data_visualization.heatmap` | Set this to `{}` to show the recorded choices in a heatmap.                                                  | No heatmap.                             |
| `insights`                   | Choose `current_streak`, `longest_streak`, or both.                                                          | No insight stats.                       |
| `streak_options`             | Holds the streak target. Required if you enable a streak insight.                                            | No streak target configured.            |
| `streak_options.frequency`   | Target days per week: `1d` through `7d`. `5d` means five successful days per week; `7d` uses a daily streak. | `7d` when `streak_options` is present.  |
| `theme`                      | Set to `checkbox` for the [checkbox layout](../checkbox/) with compatible options.                           | Regular choice buttons.                 |

You can leave out the heatmap, insights, and streak settings if you just want the buttons. Single-select habits don't show a numeric bar graph or an average insight.

## Short option lists

If every answer should count as positive, you can write `options: [Walk, Run, Cycle]` instead of giving each option a label and sentiment separately.

For answers that mean "didn't do it," use an explicit `sentiment: negative`. A plain string such as `None` still defaults to positive; Habsum doesn't guess from the wording.
