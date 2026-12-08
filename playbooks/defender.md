### Microsoft Defender

- Engine and platform updates install automatically on devices that get security intelligence updates. No action is usually needed.
- Check the versions:

```powershell
Get-MpComputerStatus | Select-Object AMEngineVersion, AMProductVersion
```

See [Microsoft Defender Antivirus updates](https://learn.microsoft.com/defender-endpoint/microsoft-defender-antivirus-updates).
