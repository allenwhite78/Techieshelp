---
title: "Home Assistant Automations in YAML: The Modern Syntax"
slug: home-assistant-automation-yaml
excerpt: "Home Assistant's automation YAML changed in 2024: triggers, conditions and actions are now plural keys, and services became actions. Here's how an automation is structured today, the modes that decide what happens when it fires twice, and the mistakes that cause loops and flaky lights."
inShort: "Since 2024, Home Assistant automations use plural triggers:, conditions: and actions: keys, with trigger: and action: inside each item. Choose the mode deliberately, such as restart for motion lights and single for alerts, and quote on, off and times so YAML keeps them as strings."
category: iot
tags: [home-assistant, json-yaml]
seoTitle: "Home Assistant Automation YAML Guide | Techies Help"
metaDescription: "How Home Assistant automation YAML works in the current syntax: triggers, conditions, actions, modes, template sensors and the most common mistakes."
relatedApp: home-assistant-yaml
keyTakeaways:
  - "Use triggers:, conditions: and actions:, with trigger: and action: inside each item."
  - "Pick the mode deliberately: restart for motion lights, single for alerts."
  - "Quote on, off and times in YAML so they stay strings."
faqs:
  - question: "Where do I put automation YAML?"
    answer: "In automations.yaml as a list item, or paste it into a new automation in the UI using the three-dot menu and 'Edit in YAML'."
  - question: "Will my old automations stop working?"
    answer: "No. Home Assistant still accepts the old platform: and service: keys, but the editor saves the new style and new examples use it."
  - question: "How do I debug an automation?"
    answer: "Open the automation and choose Traces. Each run shows which trigger fired, how each condition evaluated and what each action did."
---

# Home Assistant Automations in YAML: The Modern Syntax

The automation editor is good, but YAML is still the quickest way to copy, share and review automations. Since Home Assistant 2024.10 the structure looks a little different from older examples online.

> **Build one:** The free [Home Assistant YAML Generator](https://techieshelp.com/apps/home-assistant-yaml) creates automations, template sensors and helpers from a form, and checks for loops and invalid entity IDs.

## The structure

```yaml
- id: hall_light_on_motion_at_night
  alias: Hall light on motion at night
  triggers:
    - trigger: state
      entity_id: binary_sensor.hall_motion
      to: "on"
  conditions:
    - condition: sun
      after: sunset
  actions:
    - action: light.turn_on
      target:
        entity_id: light.hall
      data:
        brightness_pct: 30
    - delay:
        minutes: 2
    - action: light.turn_off
      target:
        entity_id: light.hall
  mode: restart
```

**Triggers** start it: state changes, numbers crossing a threshold, times, sunrise and sunset, MQTT messages. **Conditions** must all be true for it to continue. **Actions** run in order.

The older style used `trigger:`/`condition:`/`action:` as the list names, `platform:` inside triggers and `service:` for calls. It still works, but mixing the two styles in one file gets confusing.

## Modes matter

What happens if the automation triggers again while it's still running?

- **single:** the new trigger is ignored. Right for alerts.
- **restart:** the run starts again. Right for motion lights, so the off timer resets.
- **queued:** runs one after another.
- **parallel:** runs at the same time.

A motion light in single mode is the classic bug: the light switches off while someone is still in the room.

## Common mistakes

- **Unquoted on and off.** YAML reads them as booleans. Quote them: `to: "on"`.
- **State triggers without to:** fire on every attribute change, such as brightness or battery level.
- **Self-triggering loops:** an automation triggered by a light that also changes that light.
- **Numeric triggers** fire only when the value crosses the threshold, not while it stays above it.
- **Entity IDs** must be lower case with underscores, exactly as in Developer Tools → States.

## Template sensors and helpers

Template sensors calculate new values from existing ones, such as an average temperature or a count of lights on. Use `| float(0)` so an unavailable sensor doesn't break the template, and set `state_class: measurement` to get long-term statistics.

Helpers such as toggles, numbers, dropdowns and timers give automations settings you can change from the dashboard, like a guest mode switch or a target temperature.

## Check the trace

After an automation first runs, open its trace. It shows exactly which trigger fired and why each condition passed or failed, which beats guessing every time.
