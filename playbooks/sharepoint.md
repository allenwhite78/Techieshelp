### Install the security update

- Download every package listed for your version from the KB or the Catalog. Older versions have separate language-independent and language-dependent packages; install both.
- Install the packages on **every** SharePoint server in the farm.
- Then run the Products Configuration Wizard, or PSConfig, on every server, one at a time:

```powershell
PSConfig.exe -cmd upgrade -inplace b2b -wait -cmd applicationcontent -install -cmd installfeatures -cmd secureresources -cmd services -install
```

See [software updates for SharePoint Server](https://learn.microsoft.com/sharepoint/upgrade-and-update/deploy-software-updates-for-sharepoint-server-2016).

### Check it worked

In Central Administration go to **Upgrade and Migration → Check product and patch installation status**, or run:

```powershell
(Get-SPFarm).BuildVersion
```
