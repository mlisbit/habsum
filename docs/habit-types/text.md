---
title: Text / notes
description: Write daily notes or keep a note around until its next scheduled reset.
sidebar:
  order: 5
---

Text habits give you a plain-text box for things like a journal entry, a daily reflection, or notes you'd like to keep around for the week. Your changes save automatically after a short pause in typing.

## Preview

![A Journal habit with a text box for writing a note.](./images/text-placeholder.png)

## YAML config

For a fresh journal entry every day, this is all you need:

```yaml
# version: 1
habits:
  Journal:
    type: text
```

If you'd rather keep a note around through the week, add a reset schedule:

```yaml
# version: 1
habits:
  Weekly notes:
    type: text
    repeat: [monday, tuesday, wednesday, thursday, friday]
    reset: [monday]
```

This second example appears on weekdays. It starts fresh on Monday, then carries the latest note forward through the week until the next reset.

For the `# version` comment, `habits` block, and habit names, see the [overview](../overview/#how-the-yaml-fits-together).

## What each setting does

| Name     | What it does                                                                                                             | If you leave it out                              |
| -------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `type`   | Set this to `text` for a note.                                                                                           | Defaults to summation, so keep it here.          |
| `repeat` | The weekdays the habit appears. Use lowercase day names.                                                                 | Every day.                                       |
| `reset`  | The weekdays that start a fresh note window. Until the next reset, Habsum shows the latest note from the current window. | Resets every day, giving each day its own entry. |

Both weekday lists accept `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday`, and `sunday`. Each list needs at least one day.

## Repeat and reset

`repeat` controls when the card is visible. `reset` controls when the note starts fresh. They're independent, so a note can reset on a Saturday even if you've chosen to show its card only on weekdays.

For example, `reset: [monday, thursday]` starts a new note window twice a week. Leave `reset` out, or list all seven days, for a separate note each day.

A reset doesn't delete the old entries. You can still look back at earlier dates to see what you'd written then. Clearing a note in the current window keeps it blank instead of bringing an earlier note back.

Text habits don't use goals, quick-add buttons, charts, or streak insights. The `data_visualization`, `insights`, and `streak_options` settings are ignored for this type.
