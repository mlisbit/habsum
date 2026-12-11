---
title: Overview
description: What Habsum is and why I built it.
slug: index
---

Habsum is a self-hosted habit tracker that lets you configure how habits are tracked and how their history is visualized.

Rather than forcing every habit into a checkbox, counter, or daily schedule, Habsum lets you build a daily dashboard around what you actually want to track.

## Different ways to record a habit

There are four choices:

- [Summation](./habit-types/summation/) tracks a number, like pages read or minutes practiced. You can set a goal and add buttons for amounts you use often.
- [Single select](./habit-types/single-select/) lets you pick one answer from a list. For reading, that might be "None," "A bit," or "A lot."
- [Checkbox](./habit-types/checkbox/) records a quick yes or no, with an empty state for days you haven't answered yet.
- [Text / notes](./habit-types/text/) gives you a place to write. You can keep a separate entry each day or carry a note over until its next reset.

You can mix these on the same dashboard. Each habit has its own settings and can appear every day or only on certain weekdays.

## Different ways to look back

The way you record something is only part of it. You might want to see a total against a goal, compare daily amounts in a bar graph, or look for patterns in a heatmap. Streaks and averages can be useful too, depending on what you're tracking.

These are optional and depend on the habit type. One habit can have a goal and a history graph while another stays a plain note. You choose the parts that help you understand that habit.

## Setting it up

Habsum runs on your own server. Start with the [Docker Compose guide](./overview/quick-start/), or the [Unraid guide](./overview/unraid/) if that's what you're using.

Once it's running, you can configure habits in the app's habit editor or edit the YAML directly. The [habit types overview](./habit-types/overview/) explains how the config fits together, and each type has an example with explanations of its settings.
