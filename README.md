# Deferred Actions

Deferred Actions is a Home Assistant custom integration for scheduling **one-off actions to run later**.

For example, you can use it to:

- turn a heater off in 20 minutes;
- switch something on now and automatically turn it off later;
- lock the doors at a specific time tonight;
- run several Home Assistant actions together at a later time;
- schedule an action that only runs if certain conditions are still true.

Scheduled actions are saved by Home Assistant, so they survive restarts. You can view and manage them from the **Deferred Actions** sidebar panel, including editing, snoozing, pausing, rescheduling, running early, cancelling and duplicating them.

> **Minimum Home Assistant version: 2024.12.0**

Deferred Actions is intended for **one-off work**. If something should happen every day, every week, or on another repeating schedule, a normal Home Assistant automation or schedule is usually the better choice.

---

## Features

- Schedule an action after a delay or at a specific date and time
- Run one action or a complete Home Assistant action sequence
- Create and manage scheduled actions from a Home Assistant sidebar panel
- Use normal Home Assistant service/action and target pickers
- Add conditions that are checked immediately before an action runs
- Choose what should happen if Home Assistant was offline when an action was due
- Add an optional deadline after which an action must never run
- Snooze, pause, resume, reschedule, duplicate, cancel or run actions immediately
- Use **Run For** to start something now and schedule its end action for later
- Keep a configurable history of completed, cancelled, failed, missed, skipped and expired actions
- Use Deferred Actions from automations, scripts, voice workflows or other integrations
- Use optional job keys to identify related scheduled actions
- Restrict supported actions for trusted-but-limited callers with `create_safe`
- Redacted diagnostics and concise Home Assistant events

---

## Installation

**Upgrading from v1.8.1 or earlier?** Read the [upgrade and recovery notes](#upgrading-and-restoring-a-backup) before restarting Home Assistant. Scheduled jobs and automations that previously did nothing can now run.

### HACS

Deferred Actions is installed as a custom HACS repository.

1. Open **HACS** in Home Assistant.
2. Open **Integrations**.
3. Open the menu in the top-right corner and choose **Custom repositories**.
4. Add:

   ```text
   https://github.com/conorod1992/ha-deferred-actions
   ```

5. Choose **Integration** as the repository type.
6. Search for **Deferred Actions** in HACS and install it.
7. Restart Home Assistant when HACS asks.
8. Go to **Settings → Devices & services → Add integration**.
9. Search for and add **Deferred Actions**.
10. Open **Deferred Actions** from the Home Assistant sidebar.

The sidebar panel is currently available to Home Assistant administrators.

If Home Assistant restarts while you are editing, keep the tab open. When HA recreates the panel, **Restore draft** can recover an unsaved editor for the same administrator for up to 30 minutes. Review the draft before saving. Reloading or closing the browser tab clears it. If a save was already in progress, check the queue and device state before repeating it.

### Manual installation

Copy the `deferred_actions` folder from this repository into:

```text
/config/custom_components/deferred_actions/
```

Your final folder structure should therefore include:

```text
/config/custom_components/deferred_actions/manifest.json
```

Restart Home Assistant, then go to:

**Settings → Devices & services → Add integration → Deferred Actions**

---

## Getting started

For normal use, you do **not** need to write YAML.

On a cold start, the panel waits up to ten seconds for Home Assistant's editor library. If it is unavailable, you can still edit YAML and use the basic target picker. **Retry visual editor** checks again without replacing your YAML. Choose **Use visual editor** when you are ready to switch views.

### Create your first deferred action

1. Open **Deferred Actions** from the Home Assistant sidebar.
2. Create a new deferred action.
3. Give it a name, for example **Turn off office heater**.
4. Choose when it should run:
   - after a delay, such as **20 minutes**; or
   - at a specific date and time.
5. Choose the Home Assistant action you want to run.
6. Choose its target entity, device or area.
7. Save it.

The **Active** list shows pending and running actions in separate groups.

From there you can:

- edit it;
- snooze it;
- pause it;
- reschedule it;
- run it immediately;
- duplicate it;
- cancel it.

Advanced Home Assistant sequences can also be entered as YAML where needed. Quote long numeric identifiers as strings when the service accepts text. Browsers cannot represent every integer above 9,007,199,254,740,991 exactly. You can rename or reschedule a job without rewriting its unchanged actions or conditions. Use a Home Assistant action to change a field that requires an exact large integer.

---

## Common uses

### Do something later

A simple deferred action might mean:

> Turn off the office heater in 20 minutes.

Create a normal deferred action, choose a 20-minute delay, select `switch.turn_off`, and choose the heater as the target.

### Run something for a while

**Run For** is useful for cases such as:

> Turn the office heater on for 20 minutes.

Deferred Actions validates both sequences and saves a start record before the first action. The duration begins when the start sequence finishes.

**If the end action is late** controls whether it may still run after downtime, a sleeping host or a storage outage. Set `overdue_policy: execute` for an end action that should still run after a long delay. Select `execute_within_grace` with an optional `overdue_grace` to limit lateness. Omit these fields to inherit the integration defaults. This setting applies to the scheduled end after a successful start. It does not expand which actions are eligible for automatic recovery.

**Choosing targets**

- Pick the target first in the panel. The action lists show common pairs for the selected entities, including on/off switches, lights and fans. For a mixed area, pick the type of device to control and check the matching names. Locks and covers require an explicit choice. For custom services or parameters, call `deferred_actions.run_for` with explicit start and end sequences.
- With the shorthand, the start and end must resolve to the same entities. Use explicit sequences if the two actions intentionally target different entities.
- Choose specific targets. Empty selections, `all`, `none`, templated selectors and unknown device or area IDs prevent a paired start. Each direct paired end target must exist in HA's state machine or entity registry. A registered entity can still be loading.
- `run_for` resolves area, device and entity registry selections when it creates the pair. Later changes to area membership leave that list unchanged. Services that address devices directly outside an HA entity platform keep their device IDs. Ordinary deferred jobs resolve registry IDs in `target` at execution.
- For paired entity actions, `target.exclude` removes selections **before** the start and end targets are saved. HA versions with native exclusions support area, device, floor and label exclusions as well as entities. Older versions can exclude entity IDs. HA expands generic groups into members during selection. Unknown exclusions and selections with no remaining matches are rejected.
- **Run for a while** omits disabled entities when building an area or label selection. If you later enable an entity, it can appear in new timers. Existing timers and interrupted-start recovery keep their saved target IDs, even if an entity is disabled after the start.

**Device-specific timers**

The panel offers the following pairs when both services are registered and every matching entity reports the required capabilities. Choose the start action explicitly and check the names in **Applies to**. If the selection or capabilities change before dispatch, select the target again to review the new list.

| Device | Start | Scheduled end |
|---|---|---|
| Thermostat | `climate.turn_on` | `climate.turn_off` |
| Water heater | `water_heater.turn_on` | `water_heater.turn_off` |
| Valve | `valve.open_valve` | `valve.close_valve` |
| Siren | `siren.turn_on` | `siren.turn_off` |
| Vacuum | `vacuum.start` | `vacuum.stop` |

These are fixed commands. A thermostat uses its own turn-on behaviour, and a vacuum receives a stop command without a request to dock. The end action does not restore previous settings. **Check the device manually if the start fails or is interrupted.** These pairs have no automatic rollback. They do not expand access through `create_safe`.

**Combined timers**

To run a lamp and a switch together, select both, choose **Turn on · combined devices**, then check the preview and duration. Combined timers can include lights, switches, fans that support on and off, and input booleans. For an area, review the specific devices listed. Thermostats, valves and other device types require separate timers.

- Starts run one device type at a time. The scheduler records each step before dispatch. If the start is interrupted, recovery only targets eligible devices that were known to be off beforehand.
- After a successful start, **the scheduled end turns off every listed target, including devices that were already on**. Cancelling the timer removes this scheduled end and leaves the devices in their current states.
- The generated turn-offs run independently. A failed light command cannot block the switch command. A missing target or a service error marks the combined job failed. Check the devices before retrying. Returning devices do not trigger a replay.
- Changing the end sequence makes it an ordinary HA script. HA then controls execution order and error handling. For your own automations use real HA actions in `start_sequence` and `end_sequence`. The combined choice is a panel feature.

**Checks before starting**

- Each sequence needs an enabled step. HA evaluates top-level start `enabled` templates once in its limited template environment when the timer is requested. The start and its recovery record use the same result.
- Use literal `enabled` values on paired end actions. An end template could otherwise skip the turn-off. If both halves explicitly address the same device, keep both enabled or disable both. A delay, another device or a stale selector alongside the valid target cannot stand in for the missing half.
- HA must have registered every enabled, literal top-level end service. Deferred Actions checks response settings and fully literal data against that service. It repeats these checks after saving each start record and aborts if the sampled recovery targets change.
- Use literal top-level service data keys on paired actions so templates cannot add another selector. HA evaluates templated data values at execution.

**If a start fails or HA restarts**

Deferred Actions can attempt to turn off devices that were known to be off beforehand. Recovery covers consecutive, directly targeted turn-on steps at the beginning of the start sequence. Each step is recorded immediately before dispatch, so a failed first call cannot trigger recovery of a later step that was never reached. The end sequence must consist of matching, enabled turn-off steps. A delay, condition or other action ends the set of starts eligible for automatic recovery. Disabled steps are ignored when planning recovery.

Recovery attempts each eligible turn-off service independently, so one failing service cannot prevent another from running. It waits up to five seconds for all paired devices to report off, without repeating the command. If recovery is incomplete or cannot be confirmed, the job is marked failed so you can review it and check the equipment. An arbitrary end script could cause new side effects, so it is never run automatically to undo an uncertain start. Use independent safety controls on equipment that needs them.

For common actions, Deferred Actions can suggest a sensible opposite action automatically, including:

- `light.turn_on` → `light.turn_off`
- `switch.turn_on` → `switch.turn_off`
- `fan.turn_on` → `fan.turn_off`
- `input_boolean.turn_on` → `input_boolean.turn_off`
- `media_player.media_play` → `media_player.media_pause`

For anything less obvious, choose the end action yourself.

Locks, covers, alarm panels, vacuums, scenes, scripts and arbitrary actions always require an explicit end action or end sequence.

### Run several actions later

A deferred action can contain multiple Home Assistant actions, just like the action section of an automation.

For example, a bedtime action could:

1. turn off downstairs lights;
2. lock the front door;
3. set the bedroom temperature.

### Only run if something is still true

You can add Home Assistant conditions to a deferred action.

Conditions are checked **when the action is about to run**, not when you create it.

For example:

> Turn the heater off in 30 minutes, but only if it is still on.

If the condition is no longer true, Deferred Actions can:

- **Skip this run and keep it in history**
- **Cancel the action**
- **Mark the action as failed**

### Snooze or reschedule

Pending actions can be moved later without recreating them.

Use:

- **Snooze** to push a pending action later by a positive duration;
- **Reschedule** to replace its scheduled time;
- **Extend** when you want to move a scheduled time by a signed duration.

### Pause and resume

A paused deferred action stays saved but is removed from active scheduling.

When resumed, it can either use its existing time or be given a replacement time.

---

## What happens if Home Assistant was offline?

Suppose an action was due at **14:00**, but Home Assistant was restarting and came back at **14:08**.

Deferred Actions can be configured to:

- **Run it anyway**
- **Run it only if it is not too late**
- **Mark it as missed**

The default behaviour is:

```yaml
overdue_policy: execute_within_grace
overdue_grace_minutes: 15
```

That means an overdue action normally runs if Home Assistant comes back within 15 minutes of when it was due. Older actions are marked as missed instead.

This behaviour can also be overridden for an individual deferred action.

Recovery runs after Home Assistant has started. Each eligible scheduled job can wait up to 60 seconds for its directly addressed targets and services. For overdue jobs the wait starts at startup. For live timers it starts when the scheduler first finds the job due. Registry changes such as moving a device into an area also wake the wait. Other jobs can proceed, and you can edit, cancel or reschedule the waiting job. **Run now** checks availability immediately.

**During HA startup**, a job with enough time left can wait for all directly addressed devices and services in its enabled top-level actions. This includes jobs due just after HA starts. For example, a notification followed by a boiler turn-off waits for the boiler before sending the notification. The extra wait ends when the targets are ready or the startup period ends, whichever comes first. The period starts when the scheduler activates and lasts up to 60 seconds, shortened by a lower `target_ready_timeout`. Reloading the integration while HA is running does not start another settling period.

**Short deadlines take priority.** The extra wait applies only if the entire remaining startup period fits inside the job's execution window with more than two seconds left for dispatch. Otherwise, a partially available job can start immediately. If the first step is completely blocked, the normal readiness timeout and deadline checks still apply. A slow storage write or a sleeping host can still cause a job to miss its deadline.

**During normal operation**, only the first enabled step can hold up an ordinary script. If its service is registered and some targets are available, the scheduler starts the original script immediately. HA controls the order of subsequent steps and how they handle errors. The scheduler does not replay the script when a missing device returns. During recovery of an interrupted run-for start, independent turn-offs can begin as soon as one is ready, even during startup. Incomplete recovery is reported as failed.

**Disabled and unavailable entities**

When HA selects entities indirectly through an area, floor, device or label, Deferred Actions ignores entries marked disabled in HA's entity registry. For example, a disabled Lounge light will not delay a job for the other Lounge lights or trigger a failure alert. This applies whether the user, the device or the integration disabled the entity.

An enabled light that is offline still counts. The usual readiness checks and partial-failure alerts apply. Naming an entity explicitly also keeps it in the checks, even if an area selection includes the same entity. If no eligible targets remain, the panel offers no timer for that selection. A scheduled device command can wait for a match and then fail or miss its deadline.

**Generic turn commands**

For `homeassistant.turn_on`, `homeassistant.turn_off` and `homeassistant.toggle`, Deferred Actions checks which device types support the requested command when resolving areas, floors, devices and labels. For example, turning off the Lounge can switch off its heater without waiting for an offline temperature sensor or sending a failure alert about that sensor. An offline switch in the same room still counts. An area containing only sensors cannot by itself satisfy a turn-off command.

HA registers services separately for each domain. Deferred Actions recognises custom services once registered and also checks for standard services that may still be loading at startup. A switch can have a restored state before `switch.turn_off` is ready. The scheduler can wait for that service within the usual time limits. During normal operation other ready device types can proceed, and a persistently unavailable switch can still trigger a failure alert.

Explicit entity IDs stay in the checks. For `run_for`, the scheduler freezes the eligible targets for each action at creation. Generic commands do not grant permission to replay actions during interrupted-start recovery.

Set `target_ready_timeout` to a value from 0 to 600 seconds. Zero disables waiting. The overdue policy, grace period and **Don't run after** deadline still apply. The wait never extends them.

The scheduler checks the actual time again when a timer fires, including after sleep. It allows up to two seconds of live timer jitter for the overdue policy. A `valid_until` cutoff always wins.

Paused actions stay paused. The same overdue rules are applied when a paused action is resumed without a replacement time.

---

## Optional deadline

A deferred action can have a **Don't run after** time.

If the action has not started by that cutoff, it becomes `expired` and can never run.

This is useful when an action only makes sense within a certain window.

For example:

> Turn the heater off at 09:00, but never run this after 09:30.

---

## Using Deferred Actions in automations and scripts

Deferred Actions registers normal Home Assistant actions under the `deferred_actions` domain.

You can therefore call it from automations, scripts and other integrations.

### Turn off in 20 minutes

```yaml
action: deferred_actions.create
data:
  name: Turn off office heater
  delay:
    minutes: 20
  sequence:
    - action: switch.turn_off
      target:
        entity_id: switch.office_heater
```

### Turn on for 20 minutes

```yaml
action: deferred_actions.run_for
target:
  entity_id: switch.office_heater
data:
  name: Office heater timer
  duration:
    minutes: 20
  start_action: switch.turn_on
  end_action: switch.turn_off
```

### Run several actions later

```yaml
action: deferred_actions.create
data:
  name: Prepare house for bedtime
  execute_at: "2026-08-02T23:00:00+01:00"
  sequence:
    - action: light.turn_off
      target:
        area_id: downstairs

    - action: lock.lock
      target:
        entity_id: lock.front_door

    - action: climate.set_temperature
      target:
        entity_id: climate.bedroom
      data:
        temperature: 18
```

When using the **sidebar UI**, choose the date and time normally.

For actions and the panel, `execute_at` and `valid_until` accept ISO datetimes. Include an offset for an exact instant, for example `2030-08-02T23:00:00+01:00`. Without an offset, `2030-08-02T23:00:00` uses Home Assistant's configured time zone. A local time in a daylight-saving gap is invalid. If the clock repeats an hour, supply an explicit offset to choose which occurrence to use.

A single action mapping is valid wherever a sequence is accepted. For a 20-minute duration use `{minutes: 20}`, `"00:20:00"`, `"0:20:00"`, `"00:20"` or `1200` seconds. Quote clock strings in YAML. Two fields mean hours and minutes. A number or numeric string means seconds. Only `extend` accepts a negative duration.

---

## Conditions, expiry and overdue behaviour in YAML

```yaml
action: deferred_actions.create
data:
  name: Turn off office heater if it is still on
  delay:
    minutes: 30

  valid_until: "2026-08-09T09:30:00+01:00"

  overdue_policy: execute_within_grace
  overdue_grace:
    minutes: 5

  conditions:
    - condition: state
      entity_id: switch.office_heater
      state: "on"

  condition_failure: skip

  sequence:
    - action: switch.turn_off
      target:
        entity_id: switch.office_heater
```

Conditions use normal Home Assistant condition syntax.

They are validated when the deferred action is saved, then checked again immediately before execution.

### Evaluate templates at execution

A calling HA automation or script normally renders templates while it prepares service data. Use Jinja's `raw` block to pass template text through that first render. This example checks the sensor in ten minutes, even if it is currently off.

```yaml
action: deferred_actions.create
data:
  name: Check again
  delay: "00:10:00"
  conditions:
    - condition: template
      value_template: "{% raw %}{{ is_state('binary_sensor.example', 'on') }}{% endraw %}"
  sequence:
    action: persistent_notification.create
    data:
      message: "{% raw %}Sensor is {{ states('binary_sensor.example') }}{% endraw %}"
```

In the panel's own YAML editor enter the inner `{{ ... }}` directly. A deferred script has its own execution context. Capture values from the original automation (such as `trigger`) at creation if you need them later.

### Condition outcomes

`condition_failure` can be:

- `skip` — record the action as `skipped`;
- `cancel` — record it as `cancelled`;
- `fail` — record it as `failed`.

`valid_until` must be later than the scheduled execution time.

A job that has not started by its `valid_until` time becomes `expired`.

Per-job `overdue_policy` can be:

- `execute`;
- `skip`;
- `execute_within_grace`.

If omitted, the integration-wide default is used.

A supplied `overdue_grace` overrides the global grace period for that job.

---

## Extend, snooze, list and cancel

### Extend

```yaml
action: deferred_actions.extend
data:
  job_id: "JOB_ID"
  duration:
    minutes: 15
```

### Snooze

For the common postpone-only case, `snooze` moves a pending job later by a positive duration.

```yaml
action: deferred_actions.snooze
data:
  job_id: "JOB_ID"
  duration:
    minutes: 15
```

If the deferred action has a `valid_until` cutoff, snooze refuses to move the action to or beyond that time.

### List pending actions

```yaml
action: deferred_actions.list
data:
  statuses:
    - pending
```

### Cancel

```yaml
action: deferred_actions.cancel
data:
  job_id: "JOB_ID"
```

`cancel` keeps the record in history.

`delete` permanently removes the record.

Bulk cancellation and history deletion require both:

- an explicit selector; and
- `confirm_bulk: true`.

Omitting a selector never means "everything".

---

## Job keys and conflict handling

A deferred action can optionally have a `job_key`.

For a single-job command, use either `job_id` or `job_key`. A key selects one active job, including a paused or running job. More than one active match is ambiguous. Use the ID to change history. A `get` by key prefers the active match and can return a unique historical job when none is active. For `update`, select by `lookup_job_key` or ID and use `job_key` for the replacement. Include `expected_revision` to reject a stale command. For delayed controls such as phone buttons, always bind to an ID and revision together. A replacement can reuse a key and start at the same revision.

This is useful when several scheduled actions represent the same logical timer or purpose.

For example, if an automation repeatedly creates a heater auto-off timer, you might want the newest timer to replace the old one rather than creating several copies.

```yaml
action: deferred_actions.create
data:
  name: Office heater auto-off
  job_key: office_heater_auto_off
  conflict_mode: replace_same_key

  delay:
    minutes: 40

  sequence:
    - action: switch.turn_off
      target:
        entity_id: switch.office_heater
```

A running script cannot be replaced or cancelled by a key conflict. Stop it explicitly before using that key with a conflict policy. The key is protected while a `run_for` start script is running, even before its end timer appears in the queue. Administrators can use `keep_all` on both calls for concurrent jobs and select each by ID.

Available conflict modes include the following.

The panel shows the integration default when you enter a job key. Leave that selected to inherit the current setting or choose an override for this creation. The same rule applies to **Run for a while**.

- `keep_all`
- `replace_same_key`
- `cancel_same_key`
- `reject_same_key`

---

## Target discovery

Deferred Actions automatically identifies literal `entity_id` values from normal and nested Home Assistant action structures, including:

- `choose`
- `repeat`
- `parallel`
- `if` / `then` / `else`
- nested sequences

Templates are not rendered for target discovery.

If an action uses dynamic targets, you can provide `target_entities` explicitly.

Explicit targets are merged with automatically discovered targets.

---

## Restricted scheduling with `create_safe`

`create_safe` is intended for integrations, assistants or other callers that should be allowed to schedule a limited set of simple actions without being given access to arbitrary Home Assistant action sequences.

Example:

```yaml
action: deferred_actions.create_safe
data:
  name: Turn off the office light
  delay:
    minutes: 20

  action: light.turn_off

  target_entities:
    - light.office

  data:
    transition: 2
```

`create_safe` accepts one literal action instead of an arbitrary sequence.

The action must also pass the integration's restrictions:

- its domain must be enabled in the integration options;
- the operation must be in the built-in allowed action set;
- it must not be explicitly blocked;
- targets must be literal entity IDs in the same domain;
- templates are not allowed;
- arbitrary nested sequences are not allowed;
- unsupported action data is rejected.

Optional conditions are limited to literal `state` and `numeric_state` conditions.

`create_safe` reduces what a restricted caller can schedule, but it is **not** a complete Home Assistant permission sandbox.

---

## Actions reference

You do not need this section to use Deferred Actions through its sidebar panel.

The integration registers these actions under the `deferred_actions` domain:

- `create`
- `create_safe`
- `run_for`
- `get`
- `list`
- `update`
- `reschedule`
- `extend`
- `snooze`
- `pause`
- `resume`
- `cancel`
- `delete`
- `duplicate`
- `execute_now`
- `stop`
- `cancel_all`
- `delete_history`
- `cleanup_history`

Actions return JSON-serializable response data where applicable.

A create response includes the full normalized deferred-action record, UTC and local execution times, remaining seconds and an action summary.

Single-job changes can include `expected_revision`. If another caller has already changed the record, a stale update receives `revision_conflict`.

For `get`, the following lookup methods are available.

- exact job ID;
- exact job key;
- exact name;
- target entity hint;
- most recent pending job.

If more than one action matches, candidates are returned so the caller can clarify which one was intended.

Duplicating a job with `valid_until` preserves the original validity window relative to the new scheduled time rather than reusing the original absolute cutoff.

---

## Configuration

Open:

**Settings → Devices & services → Deferred Actions → Configure**

Default options are:

```yaml
overdue_policy: execute_within_grace
overdue_grace_minutes: 15
target_ready_timeout: 60

history_enabled: true
history_retention_days: 7
maximum_history_records: 500

default_conflict_mode: keep_all

frontend_panel_enabled: true

safe_allowed_domains:
  - light
  - switch
  - fan
  - media_player

safe_blocked_actions: []
```

### Overdue options

`execute`

Allows overdue actions even when very late. A deadline or condition can still prevent execution.

`skip`

Marks overdue actions as `missed`.

`execute_within_grace`

Runs overdue actions only if they are no more than the configured grace period late. Older actions are marked as `missed`.

### Restricted action options

`safe_allowed_domains` controls which domains are available to `create_safe`.

An entry in `safe_blocked_actions` always wins.

Allowing a domain does not automatically allow every operation in that domain. Deferred Actions also applies its conservative built-in action list.

---

## Job states

Deferred actions can use these states:

- `pending`
- `paused`
- `executing`
- `completed`
- `cancelled`
- `failed`
- `missed`
- `skipped`
- `expired`

Use **Stop** on a running deferred script to cancel remaining steps. It can take up to ten seconds for the request to report whether the script ended. Earlier effects and work handed off to other integrations can continue. Editing, cancelling a schedule and deleting a record require the script to finish first.

An interrupted execution (shutdown, reload or cancelled caller) is recorded as `failed`. An unfinished execution found at startup is also flagged for review. Check what already happened before using **Run now**. For a missed or failed job use its ID and respect the original deadline. Use **Duplicate** to create a fresh schedule.

Do not schedule Deferred Actions to reload its own configuration entry. Explicit self-reloads are rejected. If an indirect service call reloads the integration, the new instance takes over recovery and the interrupted script stops. You can still schedule a reload of another integration.

Put `homeassistant.restart` or `homeassistant.stop` last in a sequence. If that request initiates shutdown, the scheduler gives it up to two seconds to return and save its outcome. **Completed** means HA accepted the request. It cannot confirm that the next startup succeeded.

A script step with `stop` and `error: true` records a failed job and fires `deferred_actions_job_failed`. A normal script stop leaves the steps after it unexecuted.

`completed` means the HA script finished. A false condition step that aborts the script or a sequence with every top-level step explicitly disabled is reported as `skipped`. HA evaluates templated `enabled` values as limited templates. Use a condition to check entity state.

**Partial execution can trigger a failure alert.** A single enabled action with no available discoverable targets can fail before dispatch. For ordinary scripts, when HA's execution trace shows a recognised top-level device command ran and a selected entity remained missing or unavailable throughout the script, the job is marked `failed` and fires `deferred_actions_job_failed`. Other steps may already have succeeded. Check the listed devices before retrying, especially if the script includes notifications or toggles.

When the evidence is inconclusive, check the job details for an availability warning. A warning can reflect initial conditions, including a target that reconnected during execution or a step the script never reached. Use an explicit `target` for availability checks. For HA platforms and loaded entity components such as helpers, literal selectors in `data` and `data_template` also count as targets. Named scripts receive their service data as variables. Services outside those domains can also use those fields as ordinary data. Dynamic targets, nested scripts and physical device outcomes may be impossible to verify. Use explicit state checks and bounded retries only for actions you know are safe to repeat.

Normal finished outcomes such as expiry, skipping and policy-driven misses use `terminal_reason`.

`last_error` is reserved for genuine condition or execution failures.

---

## Sensor and events

### Sensor

Deferred Actions creates:

```text
sensor.deferred_actions
```

Its state is the number of pending actions.

Its attributes contain summary information only, including:

- paused count;
- failed count;
- next job ID;
- next job name;
- next UTC execution time;
- next local execution time.

The full queue is not stored in sensor attributes.

### Events

Home Assistant fires lifecycle events including:

- `deferred_actions_job_created`
- `deferred_actions_job_updated`
- `deferred_actions_job_started`
- `deferred_actions_job_completed`
- `deferred_actions_job_failed`
- `deferred_actions_job_cancelled`
- `deferred_actions_job_deleted`
- `deferred_actions_job_missed`
- `deferred_actions_job_skipped`
- `deferred_actions_job_expired`
- `deferred_actions_job_paused`
- `deferred_actions_job_resumed`

Event data includes the job ID and revision for lifecycle changes. It omits the stored sequence. By default Logbook shows a generic message. Enable **Show job names in new Logbook entries** in the integration options to identify future jobs by name. Anyone with access to those entries can see the names. The setting applies when each event occurs, so changing it leaves previous entries unchanged. The source events and summary sensor can still contain identifying metadata. Review recorder permissions and avoid sensitive names.

## Example automations

[Schedules and presets](examples/schedules.yaml) includes a 30-minute heater script, cancellation by a unique key if someone turns the heater off, a guarded action after sunset, a local time tomorrow, a laundry reminder and a sentence trigger. Change the sample entities before use. A condition checked at execution records a skip. The separate off-state automation cancels the outstanding timer as soon as the state changes.

[Companion app controls](examples/phone.yaml) sends failure and missed alerts. It also checks one dedicated heater key at startup and when jobs change. It warns up to five minutes before the due time. Replace the notify service and **both** example user IDs with the administrator's own phone and HA user ID. Only enable the buttons if your phone's notification events supply that authenticated user context. A missing or different user cannot operate them. Each button is bound to the job ID, revision and automation run. On a restart or change a new notification can replace the old one. Stale and expired buttons are ignored.

These examples use HA package format. Copy the desired entries into your automations and scripts, or use a package in a system already configured for packages. Keep unrestricted actions and notification controls available only to trusted callers.

---

## Voice assistants and LLMs

Deferred Actions does not add its own conversation agent, sentence grammar, Hassil sentences or native LLM tools.

You can still use its normal Home Assistant actions from:

- sentence-triggered automations;
- scripts;
- custom voice workflows;
- external integrations;
- LLM-based Home Assistant integrations.

For fixed voice phrases, create a normal Home Assistant sentence-triggered automation that calls the relevant Deferred Actions action.

For callers that should only be allowed to schedule a restricted set of simple actions, consider `deferred_actions.create_safe`.

---

## Security

The sidebar, management WebSocket commands, queue reads and unrestricted actions require an active administrator for user calls. Home Assistant system contexts without a user, including many automations, are trusted. A missing, disabled or demoted administrator account cannot run its unrestricted scheduled actions. Review scripts and automations you expose to others, including the inputs they accept.

**A script runs with its caller’s permissions.** If a household member without administrator access runs a script that calls `deferred_actions.create`, `run_for` or `extend`, HA refuses that step, even if an administrator wrote the script. Use [`create_safe`](#restricted-scheduling-with-create_safe) for a permitted single action. For a fixed routine, an administrator can configure an automation that reacts to a specific helper and supplies its own action, target and duration. Limit who can trigger it and keep unrestricted action names, templates and job keys out of user input.

An active non-admin can call `create_safe` for the configured actions on entities they can control. They need read access to condition inputs. Restricted jobs use `keep_all`. Execution rechecks the account, permissions and allowed action settings. This limits the direct call. It cannot constrain effects that other automations trigger in response.

A client-supplied source label cannot grant permissions. An administrator adopting a legacy job or changing a sequence or its conditions becomes the execution user. Timing-only changes to attributed jobs keep the previous execution user. See the legacy panel exception below.

---

## Upgrading and restoring a backup

1. Make a full Home Assistant backup, including the custom component and `.storage`. Review enabled automations that call Deferred Actions, current jobs and their targets. Corrected action registration, template rendering and recovery of older entries can make previously ineffective jobs run. Disable unwanted automations and cancel unwanted timers before upgrading.
2. Install the updated custom component and restart HA. Review **Settings → System → Repairs** and the panel. Older panel jobs without an authenticated creator remain scheduled in HA's system context. Review each flagged job, then save an edit as an administrator to adopt it or cancel it. The original owner cannot be recovered from an old record.
3. If rollback is needed, stop Home Assistant first. Preserve a separate copy of the current data. Restore a matching previous component and storage backup together, or restore the full HA backup. For v1.8.1, the automatic pre-migration copy is `.storage/deferred_actions.jobs.v1.3.bak`. Restore its contents to `.storage/deferred_actions.jobs` only while stopped. Account for actions created or already run since that backup. Restored timers can run again on startup.

The automatic copy is created privately before converting a previous queue format. After a downgrade, upgrading changed data creates a separate copy with a UTC timestamp and counter, such as `.storage/deferred_actions.jobs.v1.3.20261230T140000000000Z-1.bak`. Identical backups are reused. Choose the copy matching the version and queue you intend to restore. Keep these files private.

---

## Persistence, history and privacy

Deferred actions are stored using Home Assistant's versioned storage system.

Scheduled actions survive Home Assistant restarts.

Only an absent file starts an empty queue. An unreadable or malformed file causes setup to retry without saving over it. Invalid records and duplicate IDs within a readable queue are quarantined. They remain in storage, are counted in diagnostics and do not execute. Preserve the file and inspect Repairs before attempting recovery.

A change is acknowledged after its write has been verified. A storage outage can pause dispatch and leave an execution waiting for its final status to be saved. Check free space and write permissions. The integration backs off between retries and retries the pending save without replaying the device action. A rejected create may need to be submitted again after recovery. Check the queue first.

**A full disk can delay or prevent a scheduled turn-off.** Deferred Actions must record that a run has started before calling a device. Once storage recovers, the job is checked against its overdue policy and expiry. A grace period can elapse during the outage. Use `overdue_policy: execute` only if a late action is still appropriate. A `valid_until` cutoff still applies. No setting can make a disconnected device respond or guarantee a turn-off while HA is unavailable.

Completed, cancelled, failed, missed, skipped and expired records are cleaned according to the configured history-retention settings.

Cleanup occurs:

- at startup;
- every six hours;
- when manually requested.

Routine UI summaries do not render templates or include action data.

Diagnostics redact:

- stored action sequences;
- descriptions;
- errors;
- user identifiers.

---

## Troubleshooting

### The integration is not listed

Check that the integration exists at:

```text
/config/custom_components/deferred_actions/
```

Then restart Home Assistant.

If necessary, refresh or clear the browser cache.

### The sidebar panel is missing

Make sure:

- the frontend panel option is enabled;
- you are signed in as a Home Assistant administrator.

### A deferred action is `failed`

Open its detail view to see the error.

Missing entities, unavailable actions/services and template failures affect that deferred action only. Other scheduled actions continue normally.

### A deferred action is `missed`

The action was too late for its overdue policy. This can happen during downtime, after sleep or on resume. Choose **Run now** while it is still valid, or **Duplicate** to set a new time. Rescheduling applies to pending and paused jobs.

### A deferred action is `expired`

Its **Don't run after** / `valid_until` cutoff passed before execution began.

Expired actions cannot be executed.

### Voice control does not appear automatically

Deferred Actions does not add its own native sentences or conversation agent.

Create a Home Assistant sentence-triggered automation, script or other voice workflow that calls a Deferred Actions action.

---

## Technical notes

Deferred Actions keeps multiple independent scheduled jobs but only schedules the next due Home Assistant callback rather than creating a sleeping task for every job.

The scheduler uses status claims to prevent automatic execution and manual `execute_now` from running the same job at the same time.

Frontend updates are pushed over WebSocket rather than repeatedly polling the backend.

These implementation details are not required for normal use.

---

## Development

Use a separate Linux virtual environment for each HA version. The pytest plugins pin their own HA releases. The suite includes fast unit tests and `tests/real_ha`, which loads the integration through HA, calls registered actions and WebSocket commands, and uses real files in temporary config directories.

```sh
# Python 3.14 and HA 2026.10.4
python -m pip install -r requirements_test.txt
python scripts/set_release_version.py --check
python -m ruff format --check .
python -m ruff check .
python -m pytest

# In another environment with Python 3.12 and HA 2024.12.5
python -m pip install -r requirements_test_min.txt
python -m pytest
```

The frontend uses Lit, TypeScript, ESLint, Vitest and Vite. CI checks the committed bundle for drift. Build it before running browser tests.

```sh
cd frontend
npm ci
npm run typecheck
npm run lint
npm test
npm run build
cd ..
```

### Full Home Assistant tests

The [runtime matrix](.github/workflows/ha-runtime.yml) runs HA 2024.12.5, 2025.12.4, 2026.11.3, 2026.12.4 and 2027.1.0.dev0 at [d5d8a00](https://github.com/home-assistant/core/commit/d5d8a002d1351b700e32f33828687431a18d8143). Chromium and WebKit run on all of these versions except 2026.11.3, which runs the process tests only. HA supplies each version's matching frontend. For a development checkout, run `python -m script.translations develop --all` in the HA Core directory after installing it in editable mode. This generates the English service names used by the native action picker. CI also runs HACS and Hassfest.

Use a separate environment with the chosen HA release and no pytest plugin. This example uses Python 3.14. Run as a regular Linux user in a checkout containing commit `55330c9`. The tests use loopback, disposable HA profiles and simulated entities. They do not connect to your home.

```sh
python -m pip install homeassistant==2026.12.4
python scripts/ha_requirements.py | python -m pip install -r /dev/stdin
python scripts/ha_smoke.py
cd frontend
npx playwright install --with-deps chromium webkit
export HA_PYTHON="$(command -v python)"
npm run test:browser
npm run test:browser -- --browser=webkit
```

The smoke test boots v1.8.1 with a populated queue, upgrades it, denies read and write access temporarily, interrupts scripts and terminates a test process. It checks delayed device reports during recovery, arms a combined timer and requests an HA restart. The next process verifies both turn-offs and brings a separate relay online after its timer fires. Finally it restores the original backup, changes the old queue and upgrades it again. Permission errors during the outage and recorder warnings after the abrupt exit are expected. Check for the final `PASS` line. Keep browser traces local because they can include credentials for the temporary HA session.

---

## License

MIT
