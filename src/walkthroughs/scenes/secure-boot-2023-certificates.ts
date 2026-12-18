import type { Scene } from '../types'
import { lifelines, messages } from './_build'

/**
 * UEFI Secure Boot (Microsoft Support KB5062710, KB5062713, KB5132953): firmware checks each pre-boot component's
 * signature against the allowed database (db) and the revoked list (dbx); the KEK authorises db and dbx updates; the
 * PK, usually the OEM's, authorises KEK changes. Microsoft's 2011 certificates expired in 2026: Microsoft Corporation
 * KEK CA 2011 on 24 Jun, Microsoft Corporation UEFI CA 2011 on 27 Jun, Microsoft Windows Production PCA 2011 on
 * 19 Oct. Replacements: Microsoft Corporation KEK 2K CA 2023 (KEK), Windows UEFI CA 2023 (Windows boot manager),
 * Microsoft UEFI CA 2023 (third-party boot loaders) and Microsoft Option ROM UEFI CA 2023 (option ROMs). Expiry does
 * not stop devices starting; future boot manager and dbx updates need the 2023 certificates. Check: Get-SecureBootUEFI.
 */
export const secureBoot2023Certificates: Scene = {
  slug: 'secure-boot-2023-certificates',
  title: 'Windows boot with Secure Boot and the 2023 certificates',
  summary: 'How Secure Boot checks each piece of the Windows start-up against the firmware’s trusted certificates, what changed when Microsoft’s 2011 certificates expired in 2026, and how devices move to the 2023 ones.',
  category: 'windows',
  notation: 'sequence',
  canvas: { w: 1200, h: 620 },
  nodes: lifelines([{ id: 'fw', label: 'UEFI firmware' }, { id: 'vars', label: 'KEK, db and dbx' }, { id: 'bm', label: 'Windows Boot Manager' }, { id: 'os', label: 'Windows' }, { id: 'wu', label: 'Windows Update' }], 1200, { w: 200 }),
  edges: messages([
    ['check', 'fw', 'vars', 'Is Boot Manager’s signer in db and not in dbx?'],
    ['ok', 'vars', 'fw', 'Yes: signer trusted', true],
    ['run', 'fw', 'bm', 'Run Boot Manager'],
    ['start', 'bm', 'os', 'Verify and start the loader and kernel'],
    ['db', 'wu', 'vars', 'Add the 2023 certificates to db and KEK'],
    ['newbm', 'wu', 'bm', 'Install Boot Manager signed by Windows UEFI CA 2023'],
    ['dbx', 'wu', 'vars', 'Revoke old boot managers in dbx'],
  ], { y0: 130, step: 62 }),
  steps: [
    {
      id: 'chain', title: 'Who decides what may run',
      caption: 'Secure Boot only lets code run before Windows if it’s signed by a certificate the firmware trusts. Trusted signers are in the db, revoked code is in the dbx, and the KEK says who may change those lists. The PC maker’s Platform Key controls the KEK.',
      actions: [{ do: 'highlight', target: 'vars', colour: 'violet' }, { do: 'badge', target: 'vars', text: 'PK → KEK → db / dbx', tone: 'ok' }],
    },
    {
      id: 'check', title: 'The firmware checks Boot Manager',
      caption: 'At power-on the firmware looks at Windows Boot Manager’s signature. Its signer must be in the db and the file must not be in the dbx. If either check fails, the PC refuses to start it.',
      actions: [{ do: 'draw', edge: 'check' }, { do: 'packet', edge: 'check', label: 'signature?' }, { do: 'draw', edge: 'ok', at: 900 }, { do: 'packet', edge: 'ok', label: 'trusted', colour: 'lime', at: 900 }],
    },
    {
      id: 'handover', title: 'Then each stage checks the next',
      caption: 'Boot Manager runs and in turn checks the Windows loader and kernel before starting them, and the kernel checks early-launch drivers. Measured Boot also records each step in the TPM, which BitLocker relies on.',
      actions: [{ do: 'draw', edge: 'run' }, { do: 'packet', edge: 'run', label: 'run' }, { do: 'draw', edge: 'start', at: 800 }, { do: 'packet', edge: 'start', label: 'verify', colour: 'lime', at: 800 }],
    },
    {
      id: 'expiry', title: 'The 2011 certificates expired in 2026',
      caption: 'Microsoft’s original certificates expired in 2026: the KEK on 24 June, the third-party UEFI CA on 27 June and the Windows Production PCA, which signed Boot Manager, on 19 October. Devices still start: firmware doesn’t check expiry dates.',
      actions: [{ do: 'badge', target: 'vars', text: '2011 CAs expired', tone: 'warn' }, { do: 'highlight', target: 'vars', colour: 'amber' }],
    },
    {
      id: 'why', title: 'Why it still matters',
      caption: 'Microsoft can no longer sign new boot managers or dbx revocations with the 2011 certificates. A PC that never gets the 2023 ones keeps booting, but misses future boot-level security fixes, such as blocking a vulnerable boot manager.',
      actions: [{ do: 'badge', target: 'bm', text: 'no new fixes without 2023', tone: 'warn' }, { do: 'highlight', target: 'bm', colour: 'amber' }],
    },
    {
      id: 'update', title: 'The update, in order',
      caption: 'Windows Update first adds the 2023 certificates to the db and the KEK, then swaps Boot Manager for one signed by Windows UEFI CA 2023, and only then lets dbx revoke old ones. Doing it out of order could stop a PC starting, so it is staged.',
      actions: [{ do: 'draw', edge: 'db' }, { do: 'packet', edge: 'db', label: '2023 CAs' }, { do: 'draw', edge: 'newbm', at: 900 }, { do: 'packet', edge: 'newbm', label: 'new Boot Manager', colour: 'lime', at: 900 }, { do: 'draw', edge: 'dbx', at: 1800 }, { do: 'packet', edge: 'dbx', label: 'revoke', colour: 'violet', at: 1800 }],
    },
    {
      id: 'third-party', title: 'Linux, option ROMs and firmware quirks',
      caption: 'The 2011 third-party CA split into Microsoft UEFI CA 2023 for other operating systems’ boot loaders and Microsoft Option ROM UEFI CA 2023 for add-in cards. Some PCs ship with third-party trust switched off in firmware, so check dual-boot and RAID or GPU cards.',
      actions: [{ do: 'badge', target: 'fw', text: 'third-party CA on?', tone: 'warn' }, { do: 'highlight', target: 'fw', colour: 'violet' }],
    },
    {
      id: 'check-device', title: 'Checking a device',
      caption: 'In PowerShell, read the db with Get-SecureBootUEFI db and look for “Windows UEFI CA 2023” in it. Manage the roll-out by hardware model, update firmware first, and keep BitLocker recovery keys at hand in case a device asks for one.',
      actions: [{ do: 'badge', target: 'os', text: 'Get-SecureBootUEFI db', tone: 'ok' }, { do: 'highlight', target: ['os', 'vars'], colour: 'lime' }],
    },
  ],
  related: { tools: ['windows11-readiness', 'windows-event-id-lookup'], walkthroughs: ['bitlocker-recovery-key', 'pki-certificate-chain', 'intune-compliance-conditional-access'] },
}
