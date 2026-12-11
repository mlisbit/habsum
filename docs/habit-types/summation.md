---
title: Summation
description: Track a daily number, with optional goals, quick-add buttons, charts, and streaks.
sidebar:
  order: 2
---

Use summation when you want to count something: pages read, minutes practiced, push ups, that sort of thing. Each day has its own total. You can add a goal, but you don't have to.

## Preview

![A summation habit with a custom amount button, quick-add buttons, and progress toward a goal.](./images/summation-placeholder.png)

## YAML config

```yaml
# version: 1
habits:
  Push ups:
    type: summation
    goal: 100
    summation_options: [5, 10]
    repeat: [monday, wednesday, friday]
    data_visualization:
      heatmap: {}
      bargraph:
        period: 2w
    insights: [current_streak, longest_streak, average]
    streak_options:
      frequency: 3d
```

This adds a push-up counter on Monday, Wednesday, and Friday. The target is 100 each day, with buttons to add 5 or 10. A day counts toward the streak once its total reaches the goal, and this example aims for three successful days each week.

For the `# version` comment, `habits` block, and habit names, see the [overview](../overview/#how-the-yaml-fits-together).

## What each setting does

| Name                                 | What it does                                                                                                               | If you leave it out                              |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `type`                               | Use `summation` for a numeric total.                                                                                       | Defaults to `summation`.                         |
| `goal`                               | The daily target. Use a positive number, like `100`. Reaching or exceeding it counts as success.                           | Tracks the total without a goal progress bar.    |
| `summation_options`                  | A list of whole-number changes shown as quick-add buttons. Positive values add; negative values subtract.                  | You can still enter amounts with the `+` button. |
| `repeat`                             | The weekdays the habit appears. Use lowercase day names.                                                                   | Every day.                                       |
| `data_visualization`                 | Holds the optional chart settings below.                                                                                   | No charts.                                       |
| `data_visualization.heatmap`         | Set this to `{}` to show a heatmap of daily progress. Requires a goal.                                                     | No heatmap.                                      |
| `data_visualization.bargraph`        | Adds a bar graph of daily totals. Set its `period` too.                                                                    | No bar graph.                                    |
| `data_visualization.bargraph.period` | How much history the graph covers. Use a positive number followed by `d` for days or `w` for weeks, such as `14d` or `2w`. | Required when you add `bargraph`.                |
| `insights`                           | A list containing any of `current_streak`, `longest_streak`, and `average`.                                                | No insight stats.                                |
| `streak_options`                     | Holds the streak target. Required if `insights` includes either streak stat. Requires a goal.                              | No streak target configured.                     |
| `streak_options.frequency`           | Target days per week: `1d` through `7d`. `3d` means three successful days per week; `7d` uses a daily streak.              | `7d` when `streak_options` is present.           |

The `average` insight uses the bar graph's history window, so it needs `data_visualization.bargraph` as well. You can show a heatmap without showing streak stats, or show streak stats without a heatmap.

## Keeping it simple

You only need this for a basic counter:

```yaml
# version: 1
habits:
  Pages read:
    type: summation
```

Add the other settings when you need them. The `+` button lets you enter a custom amount even if you have quick-add buttons. For example, `summation_options: [-5, 5, 10]` adds a correction button alongside the positive amounts.
