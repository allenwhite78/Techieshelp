/** Savings from running non-production VMs only during working hours. Pure functions. */

export type Inputs = {
  vms: number
  hourly: number // compute cost per VM per hour (the part that stops when the VM is deallocated)
  storageMonthly: number // per VM, still charged while stopped
  start: string // HH:MM
  end: string // HH:MM
  days: string // e.g. "1-5" (Mon-Fri), "1-6", "0-6"
  tz: string // IANA time zone, e.g. Europe/London
  currency: string
}

export const DEFAULTS: Inputs = { vms: 20, hourly: 0.192, storageMonthly: 12, start: '07:00', end: '19:00', days: '1-5', tz: 'Europe/London', currency: '£' }

export const HOURS_PER_MONTH = 730

export type Issue = { field: keyof Inputs; msg: string }

export function parseTime(t: string): number | null {
  const m = t.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

export function dayCount(days: string): number {
  return { '1-5': 5, '1-6': 6, '0-6': 7 }[days] ?? 5
}

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  const s = parseTime(i.start)
  const e = parseTime(i.end)
  if (s === null) out.push({ field: 'start', msg: 'Use 24-hour time, e.g. 07:00' })
  if (e === null) out.push({ field: 'end', msg: 'Use 24-hour time, e.g. 19:00' })
  if (s !== null && e !== null && e <= s) out.push({ field: 'end', msg: 'The end time must be after the start time (overnight schedules aren’t supported)' })
  if (!(i.vms >= 1 && i.vms <= 100000)) out.push({ field: 'vms', msg: 'Enter between 1 and 100,000 VMs' })
  if (!(i.hourly > 0)) out.push({ field: 'hourly', msg: 'Enter the compute price per hour, e.g. 0.192' })
  if (i.storageMonthly < 0) out.push({ field: 'storageMonthly', msg: 'Storage cost can’t be negative' })
  return out
}

export function calc(i: Inputs) {
  const s = parseTime(i.start) ?? 0
  const e = parseTime(i.end) ?? 0
  const onHoursWeek = ((e - s) / 60) * dayCount(i.days)
  const onFraction = onHoursWeek / 168
  const computeAlwaysOn = i.vms * i.hourly * HOURS_PER_MONTH
  const computeScheduled = computeAlwaysOn * onFraction
  const storage = i.vms * i.storageMonthly
  const before = computeAlwaysOn + storage
  const after = computeScheduled + storage
  return {
    onHoursWeek,
    offHoursWeek: 168 - onHoursWeek,
    onFraction,
    before,
    after,
    monthlySaving: before - after,
    annualSaving: (before - after) * 12,
    savingPct: before ? ((before - after) / before) * 100 : 0,
  }
}

const pad = (n: number) => String(n).padStart(2, '0')
const hm = (t: string) => { const m = parseTime(t) ?? 0; return { h: Math.floor(m / 60), m: m % 60 } }
const AWS_DAYS: Record<string, string> = { '1-5': 'MON-FRI', '1-6': 'MON-SAT', '0-6': '*' }

/** Commands to set up the schedule in each cloud. Names are placeholders. */
export function setup(i: Inputs) {
  const a = hm(i.start)
  const b = hm(i.end)
  const days = AWS_DAYS[i.days] ?? 'MON-FRI'
  const azure = [
    '# Azure: simplest option is auto-shutdown per VM (stops it at the end of the day)',
    `az vm auto-shutdown --resource-group rg-dev --name vm-dev-01 --time ${pad(b.h)}${pad(b.m)}`,
    '# Note: --time is in UTC. Convert from ' + i.tz + ' and remember clock changes.',
    '',
    '# For start AND stop across many VMs, deploy "Start/Stop VMs v2" from the Azure Marketplace',
    '# and schedule by tag, or use an Automation runbook. Tag the VMs so the schedule finds them:',
    'az vm update --resource-group rg-dev --name vm-dev-01 --set tags.schedule=office-hours',
  ].join('\n')
  const aws = [
    '# AWS: EventBridge Scheduler calls the EC2 API directly (no Lambda needed)',
    'aws scheduler create-schedule --name dev-start \\',
    `  --schedule-expression "cron(${a.m} ${a.h} ? * ${days} *)" \\`,
    `  --schedule-expression-timezone "${i.tz}" \\`,
    '  --flexible-time-window Mode=OFF \\',
    '  --target \'{"Arn":"arn:aws:scheduler:::aws-sdk:ec2:startInstances","RoleArn":"arn:aws:iam::111122223333:role/scheduler-ec2","Input":"{\\"InstanceIds\\":[\\"i-0123456789abcdef0\\"]}"}\'',
    '',
    'aws scheduler create-schedule --name dev-stop \\',
    `  --schedule-expression "cron(${b.m} ${b.h} ? * ${days} *)" \\`,
    `  --schedule-expression-timezone "${i.tz}" \\`,
    '  --flexible-time-window Mode=OFF \\',
    '  --target \'{"Arn":"arn:aws:scheduler:::aws-sdk:ec2:stopInstances","RoleArn":"arn:aws:iam::111122223333:role/scheduler-ec2","Input":"{\\"InstanceIds\\":[\\"i-0123456789abcdef0\\"]}"}\'',
  ].join('\n')
  const gcpDays = i.days === '0-6' ? '*' : i.days === '1-6' ? '1-6' : '1-5'
  const gcp = [
    '# Google Cloud: an instance schedule resource policy',
    'gcloud compute resource-policies create instance-schedule office-hours \\',
    '  --region=europe-west2 \\',
    `  --vm-start-schedule="${a.m} ${a.h} * * ${gcpDays}" \\`,
    `  --vm-stop-schedule="${b.m} ${b.h} * * ${gcpDays}" \\`,
    `  --timezone="${i.tz}"`,
    '',
    'gcloud compute instances add-resource-policies vm-dev-01 \\',
    '  --resource-policies=office-hours --zone=europe-west2-a',
  ].join('\n')
  return { azure, aws, gcp }
}
