---
title: Overview
description: Choose a habit type and get started with Habsum's YAML config.
sidebar:
  order: 1
---

Each habit gets its own card on your dashboard. Pick the type that fits what you want to record, then add things like a goal, a heatmap, or streaks if you want them.

| Habit type                         | Good for                                                          | YAML `type`                            |
| ---------------------------------- | ----------------------------------------------------------------- | -------------------------------------- |
| [Summation](../summation/)         | Counting things like pages read, minutes practiced, or push ups   | `summation`                            |
| [Single select](../single-select/) | Picking one answer from a list                                    | `single_select`                        |
| [Checkbox](../checkbox/)           | A quick yes/no answer                                             | `single_select` with `theme: checkbox` |
| [Text / notes](../text/)           | Journaling, reflections, or a note that carries over between days | `text`                                 |

You can use the app's habit editor to set these up, or edit the YAML config directly. Both save the same habit configuration. The examples on these pages go in Habsum's YAML config editor.

## How the YAML fits together

Here's a small config with two habits:

```yaml
# version: 1
habits:
  Push ups:
    type: summation
    goal: 100

  Journal:
    type: text
```

| Name                  | What it means                                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `# version: 1`        | The config format version. Keep this comment at the top. If you leave it out, Habsum currently assumes version 1.     |
| `habits`              | The mapping that holds all your habits. Use one `habits:` block per config.                                           |
| `Push ups`, `Journal` | The habit names. These become the card headings, so give each habit its own name.                                     |
| `type`                | How the habit records data: `summation`, `single_select`, or `text`. If you leave it out, it defaults to `summation`. |

The examples on each habit page are complete configs. If you've already got habits, copy the new habit's name and settings into your existing `habits:` block. Keep the indentation the same and use spaces.

## Choosing which days a habit appears

All habit types support `repeat`. Leave it out to show the habit every day, or give it a list of weekdays:

```yaml
# version: 1
habits:
  Practice guitar:
    type: summation
    goal: 20
    repeat: [monday, wednesday, friday]
```

Use lowercase weekday names: `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`, and `sunday`. The list needs at least one day.

`repeat` controls which days the card appears. Streak targets are configured separately with `streak_options.frequency`. For text habits, `reset` controls when a fresh note starts; the [text page](../text/) explains that part.

## Charts and insights

These are optional, so you can keep a habit as simple as you like:

- **Summation** supports a goal progress bar, a heatmap, a bar graph, streaks, and an average. A goal is needed for its heatmap and streaks.
- **Single select and checkbox** support a heatmap and streaks. Each option's `sentiment` decides whether it counts as a successful day.
- **Text** is for notes. It doesn't show charts or insights.

`data_visualization` turns charts on. `insights` chooses the stats to show, such as `current_streak` or `longest_streak`. When you enable a streak insight, add `streak_options` too.

`streak_options.frequency` uses `1d` through `7d`. For example, `3d` means three successful days per week, while `7d` uses a daily streak. The default is `7d` when you leave the frequency out of a `streak_options` block.

Each habit page has an example and a field-by-field explanation.
