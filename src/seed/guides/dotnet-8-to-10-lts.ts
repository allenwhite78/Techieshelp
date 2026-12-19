/**
 * Upgrade guide (C2 proposal batch B, 19 Dec 2026): move a .NET 8 app to .NET 10 LTS. Adds /end-of-support/dotnet.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 19 Dec 2026:
 * - .NET support policy (dotnet.microsoft.com): .NET 8 and .NET 9 ended on 10 November 2026; .NET 10 (LTS, released
 *   11 November 2025) and .NET 11 (STS) are supported to 14 November 2028; LTS gets three years, STS two.
 * - Learn, "Upgrade to a new .NET version": install the SDK; optionally pin it with
 *   dotnet new globaljson --sdk-version … --roll-forward latestFeature; the only required change is TargetFramework;
 *   dotnet workload restore if needed; build and fix warnings and errors; breaking changes in .NET 9, 10 and 11; CI
 *   usually needs only version values; containers change the FROM line; hosts with a runtime install the new runtime.
 * - Learn, ASP.NET Core migration 8.0 → 9.0 and 9.0 → 10.0: global.json version, TargetFramework, and
 *   Microsoft.AspNetCore.*, Microsoft.EntityFrameworkCore.*, Microsoft.Extensions.* and System.Net.Http.Json packages to
 *   the new major version; breaking changes articles.
 * - Learn, "dotnet package list": the noun-first form from .NET 10, --outdated, --vulnerable, --deprecated;
 *   dotnet list package with the .NET 9 SDK or earlier.
 * - Learn, "Install .NET on Ubuntu": Ubuntu 24.04's own feed has .NET 10 and 8; sudo apt-get install -y
 *   aspnetcore-runtime-10.0 (or dotnet-runtime-10.0, dotnet-sdk-10.0); be cautious mixing feeds.
 */
import type { GuideSeed } from '.'

const S = {
  policy: { title: '.NET and .NET Core support policy (Microsoft)', url: 'https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core' },
  upgrade: { title: 'Upgrade to a new .NET version (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/dotnet/core/install/upgrade' },
  asp9: { title: 'Migrate from ASP.NET Core in .NET 8 to ASP.NET Core in .NET 9 (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/previous-versions/aspnet/core/migration/80-to-90?view=aspnetcore-9.0' },
  asp10: { title: 'Migrate from ASP.NET Core in .NET 9 to ASP.NET Core in .NET 10 (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/aspnet/core/migration/90-to-100' },
  breaking: { title: 'Breaking changes in .NET (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/dotnet/core/compatibility/breaking-changes' },
  pkglist: { title: 'dotnet package list (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-package-list' },
  ubuntu: { title: 'Install .NET on Ubuntu (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/dotnet/core/install/linux-ubuntu-install' },
}

export const dotnet8To10Lts: GuideSeed = {
  slug: 'dotnet-8-to-10-lts',
  title: 'Move a .NET 8 app to .NET 10 LTS',
  summary: 'Upgrade an app from .NET 8, which went out of support on 10 November 2026, to .NET 10 LTS: install the .NET 10 SDK, pin it with global.json, change the target framework, update the Microsoft packages, build, read the breaking changes, then update containers, CI and the servers’ runtime before deploying.',
  outcome: 'By the end the app targets net10.0, builds with no new warnings, runs on the .NET 10 runtime in every environment, and is supported until 14 November 2028.',
  inShort: '.NET 8 and .NET 9 went out of support on 10 November 2026. .NET 10 is the current LTS release, supported until 14 November 2028. Install the .NET 10 SDK, pin it in global.json, change TargetFramework from net8.0 to net10.0, move Microsoft.AspNetCore, Microsoft.EntityFrameworkCore and Microsoft.Extensions packages to 10.0, build and fix what the compiler reports, read the .NET 9 and 10 breaking changes, then change your container FROM lines, CI versions and server runtimes. A .NET 10 app won’t start on a server that only has the .NET 8 runtime.',
  keyPoints: [
    { point: '.NET 8 and .NET 9 went out of support on 10 November 2026.' },
    { point: '.NET 10 is the LTS release, supported until 14 November 2028.' },
    { point: 'Changing TargetFramework to net10.0 is the only required project change; the Microsoft packages move to 10.0 as well.' },
    { point: 'Read the breaking changes for both .NET 9 and .NET 10, because you skip 9.' },
    { point: 'Every server, container image and pipeline needs the .NET 10 runtime or SDK too.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['microsoft', 'canonical'],
  product: '.NET',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Free',
  freeToTry: true,
  worksWith: '.NET 8 to .NET 10 LTS (SDK 10.0.1xx), on Windows, macOS and Linux; Ubuntu 24.04 packages shown (December 2026)',
  licences: 'None',
  roles: [{ role: 'A developer with the app’s source code' }, { role: 'Someone who can change the build pipeline and the servers or container images' }],
  prerequisites: [
    { item: 'An app targeting net8.0, here the project {{project}}.csproj.' },
    { item: 'Tests you can run, and a test environment to deploy to.' },
  ],
  blastRadius: 'One app and the servers, containers and pipelines that build or run it.',
  productionWarning: 'Deploy to a test environment first. A .NET 10 build doesn’t start on a server that has only the .NET 8 runtime, so install the new runtime (or change the image) before the new build arrives.',
  sceneSlug: 'guide-dotnet-upgrade',
  variables: [
    { key: 'project', label: 'Project name', default: 'MyApp', pattern: '^[A-Za-z0-9_.-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check what you run today',
      diagramFocus: ['net8'],
      why: '.NET 8 and .NET 9 both went out of support on 10 November 2026. Note the SDK the app builds with and the runtimes each server has, so you know what to change.',
      cli: { tool: 'other', code: 'dotnet --list-sdks\ndotnet --list-runtimes\ngrep -rn "<TargetFramework" --include=*.csproj .\ncat global.json' },
      watchOut: 'Projects that target several frameworks use <TargetFrameworks> (plural); change each one.',
      verify: { expected: 'The projects target net8.0, and you know which SDK and runtimes are installed where.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.policy, S.upgrade],
    },
    {
      key: 'sdk',
      title: 'Install the .NET 10 SDK and pin it',
      diagramFocus: ['net8', 'sdk'],
      why: 'Builds need the .NET 10 SDK. A global.json pins the SDK version so every machine and pipeline builds the same way; latestFeature lets it use newer patch and feature bands.',
      cli: { tool: 'other', code: 'sudo apt-get update && sudo apt-get install -y dotnet-sdk-10.0   # Ubuntu 24.04\ndotnet new globaljson --sdk-version 10.0.100 --roll-forward latestFeature --force\ndotnet --version' },
      watchOut: 'On Ubuntu, install .NET from one feed only (Ubuntu’s own or Microsoft’s), and be cautious of mixed-up packages if you use more than one. On Windows and macOS, install from the .NET download site or your package manager.',
      verify: { expected: 'dotnet --version in the repository prints 10.0.1xx.' },
      rollback: 'Put back the previous global.json from version control.',
      sources: [S.upgrade, S.ubuntu],
    },
    {
      key: 'target',
      title: 'Change the target framework and Microsoft packages',
      diagramFocus: ['sdk'],
      why: 'Updating TargetFramework is the only required project change. ASP.NET Core’s migration guides also move the Microsoft.AspNetCore, Microsoft.EntityFrameworkCore, Microsoft.Extensions and System.Net.Http.Json packages to the new major version.',
      cli: { tool: 'other', code: 'sed -i "s#<TargetFramework>net8.0</TargetFramework>#<TargetFramework>net10.0</TargetFramework>#" {{project}}.csproj\ndotnet package list --outdated\ndotnet workload restore' },
      watchOut: 'Raise the Microsoft packages to 10.0.x and check every other package for a version that supports .NET 10. dotnet package list is the .NET 10 SDK’s form; older SDKs use dotnet list package.',
      verify: { expected: 'The project file says net10.0, and package list shows no Microsoft packages left on 8.0.' },
      rollback: 'Revert the project file and packages in version control.',
      sources: [S.upgrade, S.asp9, S.asp10, S.pkglist],
    },
    {
      key: 'build',
      title: 'Build, test and read the breaking changes',
      diagramFocus: ['sdk', 'net10'],
      why: 'The compiler’s new warnings and errors show most of what needs changing. Behaviour changes don’t always show up at build time, so read Microsoft’s breaking changes for .NET 9 as well as .NET 10, because you skip 9.',
      cli: { tool: 'other', code: 'dotnet build -c Release\ndotnet test\ndotnet run --project {{project}}.csproj' },
      watchOut: 'ASP.NET Core’s 8.0 to 9.0 migration guide replaces app.UseStaticFiles() with app.MapStaticAssets(); adopt it when you’re ready. Blazor apps have extra steps in both migration guides.',
      verify: { expected: 'The build has 0 errors and no new warnings you haven’t looked at, the tests pass, and the app runs.' },
      rollback: 'Revert the branch.',
      sources: [S.upgrade, S.breaking, S.asp9, S.asp10],
    },
    {
      key: 'pipeline',
      title: 'Update containers and CI',
      diagramFocus: ['net10'],
      why: 'Containers change their FROM lines to the .NET 10 images, and CI pipelines usually only need their .NET version values changed.',
      cli: { tool: 'other', code: '# Dockerfile\nFROM mcr.microsoft.com/dotnet/sdk:10.0 AS build\nFROM mcr.microsoft.com/dotnet/aspnet:10.0\n\n# CI: set the .NET version to 10.0.x wherever it is pinned' },
      watchOut: 'Change every stage of a multi-stage Dockerfile. An image that still uses the 8.0 runtime can’t start a net10.0 app.',
      verify: { expected: 'CI builds with the 10.0 SDK and produces an image based on a 10.0 runtime.' },
      rollback: 'Revert the Dockerfile and pipeline changes.',
      sources: [S.upgrade],
    },
    {
      key: 'runtime',
      title: 'Install the .NET 10 runtime on servers, then deploy',
      diagramFocus: ['net10', 'server'],
      why: 'Servers that run the app with a shared runtime need the .NET 10 runtime before the new build arrives. Without it, the app stops with “You must install or update .NET to run this application.”',
      cli: { tool: 'other', code: 'sudo apt-get update && sudo apt-get install -y aspnetcore-runtime-10.0   # Ubuntu 24.04\ndotnet --list-runtimes\ndotnet publish -c Release -o ./publish' },
      watchOut: 'Install the runtime alongside .NET 8 so you can roll back, and remove 8 once everything has moved. On Azure App Service, Microsoft says a configuration change is needed instead.',
      verify: { expected: 'dotnet --list-runtimes shows Microsoft.AspNetCore.App 10.0.x and Microsoft.NETCore.App 10.0.x, and the deployed app answers.' },
      rollback: 'Redeploy the .NET 8 build; the 8.0 runtime is still installed.',
      sources: [S.upgrade, S.ubuntu],
    },
  ],
  finalChecks: '{{project}} targets net10.0, global.json pins the 10.0 SDK, the Microsoft packages are on 10.0.x, the build and tests pass, containers use the 10.0 images, CI builds with 10.0, and every server runs the app on the .NET 10 runtime.',
  teardown: 'After every environment runs .NET 10, remove the .NET 8 runtimes and SDKs from servers and build agents (sudo apt-get remove aspnetcore-runtime-8.0 dotnet-sdk-8.0 on Ubuntu).',
  related: {
    tools: ['dockerfile-generator', 'cicd-pipeline-generator', 'systemd-unit-generator'],
    walkthroughs: ['change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['java-17-to-25-lts', 'nodejs-to-26-lts', 'python-310-to-313-upgrade'],
  },
  nextSteps: [
    { label: 'Dockerfile generator', href: '/apps/dockerfile-generator' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When did .NET 8 support end?', answer: 'Microsoft ended support for .NET 8, and for .NET 9, on 10 November 2026.' },
    { question: 'How long is .NET 10 supported?', answer: '.NET 10 is a Long Term Support release, supported until 14 November 2028.' },
    { question: 'Can I go straight from .NET 8 to .NET 10?', answer: 'Yes: change the target framework from net8.0 to net10.0. Read the breaking changes for both .NET 9 and .NET 10, because the app skips 9.' },
    { question: 'Why does my app say “You must install or update .NET to run this application”?', answer: 'The server has an older runtime than the app targets. Install the .NET 10 runtime (aspnetcore-runtime-10.0 for web apps on Ubuntu) or deploy a self-contained build.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 19 Dec 2026 by build chat 2 (C2 proposal batch B) under the label-to-source check, from Microsoft’s .NET support policy, Learn’s upgrade, ASP.NET Core migration (8→9, 9→10), dotnet package list and Ubuntu install pages. Run here on Ubuntu 24.04.5 with Ubuntu’s dotnet-sdk-8.0 (8.0.134) and dotnet-sdk-10.0 (10.0.116): dotnet new web -f net8.0 built and answered; dotnet new globaljson --sdk-version 10.0.100 --roll-forward latestFeature selected 10.0.116; the TargetFramework sed, build (0 warnings, 0 errors), run, publish and dotnet package list --outdated worked; the published net10.0 app on a copy of the host with only the 8.0 runtimes stopped with “You must install or update .NET to run this application.” NuGet isn’t reachable from here, so the test app had no package references and the build used an empty package source. Ours, not Microsoft’s: the grep and cat in step 1, the sed one-liner (edit by hand if you prefer), the Dockerfile sdk:10.0 build stage (Learn shows the aspnet FROM line), keeping .NET 8 for rollback, and the teardown. MapStaticAssets and the Blazor steps are only pointed to. Re-audit round 9 (19 Dec 2026): 13 items re-checked; 0 errors; two wordings narrowed to their sources (MapStaticAssets is a migration-guide step; App Service needs a configuration change).',
}
