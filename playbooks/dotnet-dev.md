### .NET runtimes and SDKs

- On Windows, .NET 8 and later can update through Microsoft Update. Client devices get them automatically; **servers are opt-in**. See [.NET updates through Microsoft Update](https://devblogs.microsoft.com/dotnet/net-core-updates-coming-to-microsoft-update/).
- Otherwise install the new runtime or SDK from [dotnet.microsoft.com](https://dotnet.microsoft.com/download), or your package manager on Linux and macOS.
- Self-contained apps carry their own runtime: rebuild and redeploy them.

```bash
dotnet --list-runtimes
dotnet --list-sdks
```

### Visual Studio and developer tools

- Visual Studio: open the **Visual Studio Installer** and choose **Update**.
- Visual Studio Code updates itself; check **Help → Check for Updates**.
- NuGet packages (MSAL, TestPlatform and similar): update the package reference and rebuild.
- Azure DevOps Server: install the patch listed in the KB on each application tier server.
