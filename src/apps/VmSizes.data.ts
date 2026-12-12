/**
 * A common set of VM sizes across AWS, Azure and Google Cloud (December 2026). Not the newest generations: AWS
 * 8th generation (M8i, M8g, C8i, R8i), Azure v6 and Google Cloud N4/C4 aren't listed yet, and the page says so.
 * vCPU and memory (GiB) from each provider's documentation. A small, representative set:
 * general purpose, compute optimised, memory optimised and burstable, x86 and Arm.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export type Cloud = 'aws' | 'azure' | 'gcp'
export type Family = 'general' | 'compute' | 'memory' | 'burstable'
export type Arch = 'x86' | 'arm'
export type Size = { cloud: Cloud; name: string; vcpu: number; mem: number; family: Family; arch: Arch; series: string }

const s = (cloud: Cloud, family: Family, arch: Arch, series: string, rows: [string, number, number][]): Size[] =>
  rows.map(([name, vcpu, mem]) => ({ cloud, name, vcpu, mem, family, arch, series }))

const ladder = (fmt: (n: number) => string, perCpu: number, counts: number[]): [string, number, number][] => counts.map((c) => [fmt(c), c, c * perCpu])
const awsSuffix = (c: number) => (c === 2 ? 'large' : c === 4 ? 'xlarge' : `${c / 4}xlarge`)

export const SIZES: Size[] = [
  // AWS
  ...s('aws', 'burstable', 'x86', 'T3', [['t3.micro', 2, 1], ['t3.small', 2, 2], ['t3.medium', 2, 4], ['t3.large', 2, 8], ['t3.xlarge', 4, 16], ['t3.2xlarge', 8, 32]]),
  ...s('aws', 'general', 'x86', 'M7i', ladder((c) => `m7i.${awsSuffix(c)}`, 4, [2, 4, 8, 16, 32, 48, 64, 96])),
  ...s('aws', 'general', 'arm', 'M7g (Graviton3)', ladder((c) => `m7g.${awsSuffix(c)}`, 4, [2, 4, 8, 16, 32, 48, 64])),
  ...s('aws', 'compute', 'x86', 'C7i', ladder((c) => `c7i.${awsSuffix(c)}`, 2, [2, 4, 8, 16, 32, 48, 64, 96])),
  ...s('aws', 'memory', 'x86', 'R7i', ladder((c) => `r7i.${awsSuffix(c)}`, 8, [2, 4, 8, 16, 32, 48, 64, 96])),
  ...s('aws', 'memory', 'arm', 'R7g (Graviton3)', ladder((c) => `r7g.${awsSuffix(c)}`, 8, [2, 4, 8, 16, 32, 48, 64])),
  // Azure
  ...s('azure', 'burstable', 'x86', 'Bsv2', [['Standard_B2ts_v2', 2, 1], ['Standard_B2ls_v2', 2, 4], ['Standard_B2s_v2', 2, 8], ['Standard_B4ls_v2', 4, 8], ['Standard_B4s_v2', 4, 16], ['Standard_B8s_v2', 8, 32], ['Standard_B16s_v2', 16, 64]]),
  ...s('azure', 'general', 'x86', 'Dsv5', ladder((c) => `Standard_D${c}s_v5`, 4, [2, 4, 8, 16, 32, 48, 64, 96])),
  ...s('azure', 'general', 'arm', 'Dpsv5 (Ampere)', ladder((c) => `Standard_D${c}ps_v5`, 4, [2, 4, 8, 16, 32, 48, 64])),
  ...s('azure', 'compute', 'x86', 'Fsv2', ladder((c) => `Standard_F${c}s_v2`, 2, [2, 4, 8, 16, 32, 48, 64, 72])),
  ...s('azure', 'memory', 'x86', 'Esv5', ladder((c) => `Standard_E${c}s_v5`, 8, [2, 4, 8, 16, 32, 48, 64])),
  // Google Cloud
  ...s('gcp', 'burstable', 'x86', 'E2 shared-core', [['e2-micro', 2, 1], ['e2-small', 2, 2], ['e2-medium', 2, 4]]),
  ...s('gcp', 'general', 'x86', 'E2', ladder((c) => `e2-standard-${c}`, 4, [2, 4, 8, 16, 32])),
  ...s('gcp', 'general', 'x86', 'N2', ladder((c) => `n2-standard-${c}`, 4, [2, 4, 8, 16, 32, 48, 64, 80, 96, 128])),
  ...s('gcp', 'general', 'arm', 'T2A (Ampere)', ladder((c) => `t2a-standard-${c}`, 4, [1, 2, 4, 8, 16, 32, 48])),
  ...s('gcp', 'compute', 'x86', 'N2 high-CPU', ladder((c) => `n2-highcpu-${c}`, 1, [2, 4, 8, 16, 32, 48, 64, 80, 96])),
  // 8 GB per vCPU up to 96; n2-highmem-128 has 864 GB, not 1,024 (Google's N2 machine type table).
  ...s('gcp', 'memory', 'x86', 'N2 high-memory', [...ladder((c) => `n2-highmem-${c}`, 8, [2, 4, 8, 16, 32, 48, 64, 80, 96]), ['n2-highmem-128', 128, 864]]),
]

export const CLOUD_LABEL: Record<Cloud, string> = { aws: 'AWS', azure: 'Azure', gcp: 'Google Cloud' }
export const FAMILY_LABEL: Record<Family, string> = { general: 'General purpose', compute: 'Compute optimised', memory: 'Memory optimised', burstable: 'Burstable' }

/** Official sources for the figures (APP_PRINCIPLES 4.3), shown with the "last checked" note. */
export const SOURCES: Source[] = [
  { label: 'Amazon EC2 instance types (AWS)', url: 'https://aws.amazon.com/ec2/instance-types/' },
  { label: 'Virtual machine sizes overview (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/azure/virtual-machines/sizes/overview' },
  { label: 'General-purpose machine family (Google Cloud)', url: 'https://docs.cloud.google.com/compute/docs/general-purpose-machines' },
]
