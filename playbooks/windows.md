### Ways to install

- **Windows Update** (unmanaged devices): Settings → Windows Update → Check for updates. The security update installs automatically and asks for a restart.
- **Windows Update for Business, Intune update rings or Windows Autopatch**: the update follows your ring's deferral and deadline settings. See [Windows Autopatch](https://learn.microsoft.com/windows/deployment/windows-autopatch/overview/windows-autopatch-overview).
- **WSUS or Configuration Manager**: approve the cumulative update. It is in the **Security Updates** classification; make sure that classification (and **Updates**, for the servicing stack) is synchronised for the product.
- **Microsoft Update Catalog**: download the `.msu` from the Catalog link and install it with `wusa.exe` or `DISM /Online /Add-Package`.

### Before you install

- From Windows 11, version 24H2 and Windows Server 2025, a Catalog install can need an earlier **checkpoint cumulative update** first. Put all the `.msu` files Microsoft lists for the KB in one folder and install them in order. See [checkpoint cumulative updates](https://learn.microsoft.com/windows/deployment/update/catalog-checkpoint-cumulative-updates).
- The servicing stack update is included in the cumulative update for current versions. Any separate prerequisite is listed under this KB.
- **Hotpatch** (Windows 11 Enterprise with a qualifying licence through Windows Autopatch, and Windows Server 2025 Datacenter: Azure Edition or Azure Arc-connected Windows Server 2025): hotpatch months install without a restart, but only on devices running the latest baseline cumulative update. See [hotpatch for Windows](https://learn.microsoft.com/windows/deployment/windows-autopatch/manage/windows-autopatch-hotpatch-updates).
- **Windows 10, version 22H2**: only available to devices enrolled in [Extended Security Updates (ESU)](https://learn.microsoft.com/windows/whats-new/extended-security-updates).

### Roll it out

Install on a pilot group first, then the wider estate, then servers in their maintenance windows. Take a backup or snapshot of servers before you start.
