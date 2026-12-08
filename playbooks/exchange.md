### Install the security update

- Exchange Server security updates are separate downloads, not part of the Windows cumulative update. Each one is for a specific Cumulative Update (CU): check which CU you run first.
- If you install the `.msp` by hand, run it from an **elevated** command prompt (right-click → Run as administrator). With User Account Control on, a non-elevated install can leave OWA and ECP broken. See [OWA or ECP stops working after you install a security update](https://learn.microsoft.com/exchange/troubleshoot/client-connectivity/owa-stops-working-after-update). The self-extracting `.exe` package and Microsoft Update handle elevation for you ([KB5011363](https://support.microsoft.com/help/5011363)).
- **DAG members**: update one server at a time. Put it into maintenance mode, install, restart if asked, take it out of maintenance mode, then move to the next. See [install Exchange Server updates](https://learn.microsoft.com/exchange/plan-and-deploy/install-cumulative-updates).
- Hybrid: update the server that runs the Hybrid Configuration Wizard as well.

### Check it worked

```powershell
Get-ExchangeServer | Format-List Name, AdminDisplayVersion
Get-Command ExSetup | ForEach-Object { $_.FileVersionInfo }
```

`AdminDisplayVersion` shows the Cumulative Update; the `ExSetup` file version shows the exact build including the security update. Compare it with [Exchange Server build numbers](https://learn.microsoft.com/exchange/new-features/build-numbers-and-release-dates).

Then run Microsoft's [Exchange Server Health Checker](https://aka.ms/ExchangeHealthChecker) script (CSS-Exchange on GitHub). It confirms the build and flags missing settings.

### Customer action

Some Exchange fixes need extra steps, such as enabling a setting after the update. When Microsoft marks that, it is shown on the CVE above. Follow the linked guidance.
