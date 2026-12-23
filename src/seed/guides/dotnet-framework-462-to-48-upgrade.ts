/**
 * Upgrade guide (C2 proposal round 4, batch J): .NET Framework 4.6.2 to 4.8 or 4.8.1 on Windows servers.
 * Brings the /end-of-support/dotnet-framework page. Label-to-source checked (npm run guides:labels).
 * Sources checked 23 Dec 2026 (Microsoft):
 * - Support policy and lifecycle FAQ: 4.6.2 ends 12 Jan 2027; 4.7 to 4.8.1 follow the Windows version; no recompile needed.
 * - Install on Windows and Windows Server: 2016 up to 4.8; 2019 up to 4.8; 2022 up to 4.8.1; 2025 includes 4.8.1.
 * - Determine which versions are installed: Release values. Deployment guide: /q /norestart /log, return codes.
 * - KB4486129 (4.8 on Server 2016). Application compatibility; runtime changes for 4.8.x.
 * Not run (no Windows here).
 */
import type { GuideSeed } from '.'

const D = 'https://learn.microsoft.com/en-us/dotnet/framework'
const S = {
  policy: { title: '.NET Framework support policy (Microsoft)', url: 'https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-framework' },
  faq: { title: 'Lifecycle FAQ: .NET Framework (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/lifecycle/faq/dotnet-framework' },
  install: { title: 'Install .NET Framework on Windows and Windows Server (Microsoft Learn)', url: `${D}/install/on-windows-and-server` },
  detect: { title: 'Determine which .NET Framework versions are installed (Microsoft Learn)', url: `${D}/install/how-to-determine-which-versions-are-installed` },
  deploy: { title: '.NET Framework deployment guide for developers (Microsoft Learn)', url: `${D}/deployment/deployment-guide-for-developers` },
  compat: { title: 'Application compatibility in .NET Framework (Microsoft Learn)', url: `${D}/migration-guide/application-compatibility` },
  runtime: { title: 'Runtime changes for migration to .NET Framework 4.8.x (Microsoft Learn)', url: `${D}/migration-guide/runtime/4.8.x` },
  kb2016: { title: 'KB4486129: .NET Framework 4.8 for Windows Server 2016 (Microsoft Support)', url: 'https://support.microsoft.com/en-us/servicing/os/windows-10/2020/01/microsoft-net-framework-4-8-for-windows-10-version-1607-windows-10-version-1703-and-windows-server-2' },
  offline: { title: 'KB4503548: .NET Framework 4.8 offline installer (Microsoft Support)', url: 'https://support.microsoft.com/en-us/servicing/dotnetframework/2019/10/microsoft-net-framework-4-8-offline-installer-for-windows' },
  exchange: { title: 'Exchange Server supportability matrix (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/exchange/plan-and-deploy/supportability-matrix' },
  devPack: { title: 'Install .NET Framework for developers (Microsoft Learn)', url: `${D}/install/guide-for-developers` },
}

export const dotnetFramework462To48Upgrade: GuideSeed = {
  slug: 'dotnet-framework-462-to-48-upgrade',
  title: 'Upgrade .NET Framework 4.6.2 to 4.8 on Windows servers',
  summary: 'Find the servers still on .NET Framework 4.6.2 before support ends on 12 January 2027, choose 4.8 or 4.8.1 for each version of Windows, test your applications, install it silently and check the result. Most applications run without being rebuilt.',
  outcome: 'By the end every server in your list runs .NET Framework 4.8 or 4.8.1, your applications work on it, and you know which servers also need a newer version of Windows.',
  inShort: 'Support for .NET Framework 4.6.2 ends on 12 January 2027. Read the Release value in the registry to find it: 394802 up to 460797 means 4.6.2. Install 4.8 on Windows Server 2016 and 2019, or 4.8.1 on Windows Server 2022. It replaces the older 4.x version, and most applications run without being rebuilt. Test on a copy first, then run the offline installer with /q /norestart and restart. Windows Server 2016 loses support on the same day, so updating .NET alone doesn’t keep it supported.',
  keyPoints: [
    { point: 'Versions 4.7 to 4.8.1 have no end date of their own: they’re supported as long as Windows is.' },
    { point: 'Windows Server 2016 ends on the same day, 12 January 2027. It needs a newer Windows or paid updates as well.' },
    { point: '4.8 replaces 4.6.2 on the server. You can’t have both.' },
    { point: 'Applications don’t need rebuilding, but do need testing.' },
    { point: 'Return code 3010 means it worked and needs a restart.' },
  ],
  guideType: 'migrate',
  category: 'windows',
  vendors: ['microsoft'],
  product: '.NET Framework',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Windows Server 2016, 2019 and 2022, and Windows 10 and 11 (December 2026)',
  roles: [{ role: 'Local administrator on each server' }],
  prerequisites: [
    { item: 'A list of servers, and PowerShell remoting to them if you want to check them all at once.' },
    { item: 'The offline installer for 4.8 or 4.8.1, from Microsoft’s .NET download site.' },
    { item: 'A test server, or a copy of a real one, with the same applications.' },
  ],
  blastRadius: 'Every .NET Framework 4.x application on the server, including IIS sites, Windows services and management tools. The server restarts.',
  productionWarning: 'Some products support only certain .NET Framework versions, Exchange Server among them. Check each product’s own support page before you install.',
  sceneSlug: 'guide-dotnet-framework-48',
  variables: [
    { key: 'server1', label: 'First server', default: 'web01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'server2', label: 'Second server', default: 'app01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'installer', label: 'Offline installer', default: 'C:\\Install\\ndp48-x86-x64-allos-enu.exe', pattern: '^[A-Za-z]:\\\\[A-Za-z0-9 ._\\\\-]+\\.exe$', help: 'The file you downloaded' },
    { key: 'sites', label: 'Folder with your web applications', default: 'C:\\inetpub', pattern: '^[A-Za-z]:\\\\[A-Za-z0-9 ._\\\\-]+$' },
  ],
  steps: [
    {
      key: 'find',
      title: 'Find the servers on 4.6.2',
      diagramFocus: ['servers'],
      why: 'The registry’s Release number is the reliable way to tell. Folder names and Programs and Features aren’t.',
      powershell: "$servers = '{{server1}}', '{{server2}}'\nInvoke-Command -ComputerName $servers -ScriptBlock {\n  $r = Get-ItemPropertyValue -LiteralPath 'HKLM:SOFTWARE\\Microsoft\\NET Framework Setup\\NDP\\v4\\Full' -Name Release\n  $v = if ($r -ge 533320) { '4.8.1' } elseif ($r -ge 528040) { '4.8' } elseif ($r -ge 461808) { '4.7.2' }\n    elseif ($r -ge 461308) { '4.7.1' } elseif ($r -ge 460798) { '4.7' } elseif ($r -ge 394802) { '4.6.2' }\n    else { 'older than 4.6.2' }\n  [pscustomobject]@{ Release = $r; Framework = $v; Windows = (Get-CimInstance Win32_OperatingSystem).Caption }\n} | Select-Object PSComputerName, Windows, Framework, Release",
      watchOut: 'An error about a missing path means that server has nothing newer than .NET Framework 4.0, which has been out of support since 2016. .NET Framework 3.5 is separate, sits alongside 4.x and isn’t changed by this guide.',
      verify: { expected: 'One line for each server. Anything on 4.6.2 or older needs updating.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.detect, S.policy],
    },
    {
      key: 'choose',
      title: 'Choose the version for each server',
      diagramFocus: ['servers', 'v48'],
      why: 'The newest version you can install depends on Windows. If a server is losing Windows support too, decide what to do about that first.',
      portal: {
        settings: [
          { setting: 'Windows Server 2016', value: '.NET Framework 4.8. Windows itself ends on 12 January 2027, so plan an upgrade or paid Extended Security Updates' },
          { setting: 'Windows Server 2019', value: 'Comes with 4.7.2, which is still supported. 4.8 is the newest it can run' },
          { setting: 'Windows Server 2022', value: 'Comes with 4.8. You can install 4.8.1' },
          { setting: 'Windows Server 2025', value: 'Comes with 4.8.1. Nothing to do' },
        ],
      },
      watchOut: 'If you’re about to upgrade a server to Windows Server 2022 or 2025, you get a newer .NET Framework with it. You may not need a separate step.',
      verify: { expected: 'A target version for every server, and a Windows plan for each one on Server 2016.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.install, S.faq, S.policy],
    },
    {
      key: 'test',
      title: 'Test your applications',
      diagramFocus: ['test', 'apps'],
      why: 'An application built for an older version runs in a compatibility mode for that version, so most need no change. A few behaviours still differ.',
      powershell: "# which version each web application asks for\nGet-ChildItem '{{sites}}' -Recurse -Filter web.config -ErrorAction SilentlyContinue |\n  Select-String -Pattern 'targetFramework=\"[^\"]+\"' |\n  Select-Object Path, @{ n = 'Setting'; e = { $_.Matches[0].Value } }",
      watchOut: 'Read Microsoft’s list of runtime changes for 4.8, and the 4.7 lists too, because you’re passing through those versions. Changing targetFramework or rebuilding switches on more changes, so do that later as a separate job.',
      verify: { expected: 'On a test server with 4.8 installed, your applications start, sign people in, reach their databases and other services, and print or export as before.' },
      rollback: 'Restore the test server from its snapshot.',
      sources: [S.compat, S.runtime, S.faq, S.exchange],
    },
    {
      key: 'install',
      title: 'Install it',
      diagramFocus: ['servers', 'v48'],
      why: 'The offline installer works without internet access and doesn’t stop to ask questions. You can also offer 4.8 through WSUS.',
      powershell: "# take a snapshot or backup first, then on the server, as administrator:\nGet-AuthenticodeSignature '{{installer}}' | Select-Object Status, @{ n = 'Signer'; e = { $_.SignerCertificate.Subject } }\n\n$p = Start-Process -FilePath '{{installer}}' -ArgumentList '/q', '/norestart', '/log', 'C:\\Windows\\Temp\\dotnet48' -Wait -PassThru\n$p.ExitCode",
      watchOut: 'Close applications that use .NET Framework first, and stop IIS sites if you can. Code 5100 means the server doesn’t meet the requirements: install the latest Windows updates and try again. For any other error, read the log.',
      verify: { expected: 'The signature is Valid and from Microsoft, and the exit code is 0, 1641 or 3010. The last two mean it worked and needs a restart.' },
      rollback: 'Restore the snapshot. On Windows Server 2016 you can also remove Update for Microsoft Windows (KB4486129) under Installed Updates and restart, which takes the server back to 4.6.2.',
      sources: [S.deploy, S.offline, S.kb2016],
    },
    {
      key: 'restart',
      title: 'Restart, update and check',
      diagramFocus: ['v48', 'apps'],
      why: 'The new version isn’t fully in place until the restart. Its security fixes then come as their own .NET Framework updates.',
      powershell: "Invoke-Command -ComputerName {{server1}} -ScriptBlock { Restart-Computer -Force }\n\n# give it a few minutes to come back, then:\nInvoke-Command -ComputerName {{server1}} -ScriptBlock {\n  Get-ItemPropertyValue -LiteralPath 'HKLM:SOFTWARE\\Microsoft\\NET Framework Setup\\NDP\\v4\\Full' -Name Release\n}",
      watchOut: 'Run Windows Update again after the restart, because updates for 4.8 are offered only once it’s installed. The first start of each application can be slower than usual.',
      verify: { expected: '528040 or higher for 4.8, or 533320 or higher for 4.8.1. The applications work, and Windows Update has nothing left to install.' },
      rollback: 'As in step 4.',
      sources: [S.detect, S.kb2016],
    },
    {
      key: 'retarget',
      title: 'Later: build for 4.8',
      diagramFocus: ['apps'],
      why: 'This is optional for support. It’s worth doing for code you still work on, because the application then gets 4.8’s newer behaviour rather than a compatibility mode.',
      portal: {
        settings: [
          { setting: 'On the build machine', value: 'Install the .NET Framework 4.8 Developer Pack' },
          { setting: 'In each project', value: 'Set the target framework to .NET Framework 4.8 and rebuild' },
          { setting: 'In web.config', value: 'Set targetFramework to 4.8 on compilation and on httpRuntime' },
        ],
      },
      watchOut: 'Read Microsoft’s retargeting lists for 4.7 and 4.8 first, and test again. For new work, use the current .NET instead: .NET Framework gets fixes, not new versions.',
      verify: { expected: 'The application builds, passes its tests and runs on a server with 4.8.' },
      rollback: 'Set the target framework back and rebuild.',
      sources: [S.compat, S.devPack, S.runtime],
    },
  ],
  finalChecks: 'Step 1’s command shows 4.7 or later on every server, the applications work, Windows Update is clean, and every Windows Server 2016 machine has an upgrade date or paid updates.',
  teardown: 'Delete the snapshots once the applications have run normally for a week or so. Remove the installer and the logs in C:\\Windows\\Temp.',
  related: {
    tools: ['powershell-admin-builder', 'powershell-bash-translator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['windows-server-2016-upgrade-2025', 'windows-server-2016-esu-azure-arc', 'dotnet-8-to-10-lts'],
  },
  nextSteps: [
    { label: 'Windows Server 2016: upgrade to 2025', href: '/guides/windows-server-2016-upgrade-2025' },
    { label: 'Move a .NET 8 app to .NET 10', href: '/guides/dotnet-8-to-10-lts' },
  ],
  faqs: [
    { question: 'When does .NET Framework 4.6.2 support end?', answer: 'On 12 January 2027. Versions 4.7, 4.7.1, 4.7.2, 4.8 and 4.8.1 have no end date of their own, and are supported for as long as the version of Windows they run on.' },
    { question: 'Do I have to rebuild my applications?', answer: 'No. Microsoft says recompiling isn’t needed to run on 4.6.2 or later. Test them, because a small number of fixes change behaviour.' },
    { question: 'Should I install 4.8 or 4.8.1?', answer: 'Use 4.8.1 where Windows supports it, and 4.8 everywhere else. Both are supported. Windows Server 2016 and 2019 can’t run 4.8.1.' },
    { question: 'Should I move to .NET 10 instead?', answer: 'For applications you still develop, plan for it. It’s a porting project rather than an update, so install 4.8 first to stay supported in the meantime.' },
    { question: 'Is installing 4.8 on Windows Server 2016 enough?', answer: 'No. Windows Server 2016 leaves support on the same day. You need a newer version of Windows, or Extended Security Updates.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 23 Dec 2026 by build chat 2 (C2 proposal round 4, batch J) under the label-to-source check. Not run: there’s no Windows or PowerShell here, so the scripts need a try on a real server at the next review. Release values, switches and return codes are from Microsoft Learn. The default installer file name comes from a Microsoft Q&A post, so the reader enters their own. Ours, not Microsoft’s: the inventory and web.config scripts, the signature check, removing KB4486129 as a way back (Microsoft’s page says where it’s listed, not how to remove it), slower first starts, and the teardown timing.',
}
