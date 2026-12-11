---
title: "Decoding Windows Error Codes: HRESULTs, 0x8007xxxx, NTSTATUS and Blue Screen Stop Codes"
slug: windows-error-codes-hresult-bsod
excerpt: "0x80070005, -2147024891 and \"Access is denied\" are the same error. Here's how Windows error codes are built, how to decode any HRESULT or NTSTATUS, and how to find the driver behind a blue screen."
inShort: "Windows error codes starting 0x8007 are Win32 errors wrapped in an HRESULT, and the last four hex digits are the Win32 code. Negative decimals in logs are HRESULTs printed as signed integers, so -2147024891 is 0x80070005, and certutil -error prints Windows’ own message for almost any code."
category: microsoft-365
tags: [windows, troubleshooting]
seoTitle: "Windows Error Codes: HRESULT, 0x8007, BSOD | Techies Help"
metaDescription: "Decode Windows error codes: HRESULT structure, 0x8007 Win32 errors, negative codes in logs, NTSTATUS, and finding the driver behind a blue screen."
relatedApp: windows-error-translator
keyTakeaways:
  - "Codes starting 0x8007 are Win32 errors wrapped in an HRESULT. The last four hex digits are the Win32 code."
  - "Negative decimal codes in logs are HRESULTs printed as signed integers: -2147024891 is 0x80070005."
  - "certutil -error <code> prints Windows' own message for almost any code."
faqs:
  - question: "What does 0x80070005 mean?"
    answer: "Access is denied. 0x8007 means the error came from Win32, and 0x0005 is ERROR_ACCESS_DENIED. Check permissions, whether the process is elevated, and whether security software is blocking it."
  - question: "Why do some error codes look negative?"
    answer: "HRESULTs are 32-bit values with the top bit set for failures, so programs that print them as signed integers show a negative number. -2147024891 and 0x80070005 are the same code."
  - question: "How do I find which driver caused a blue screen?"
    answer: "Check the stop screen or the System event log for a named .sys file, and open the minidump in C:\\Windows\\Minidump with WinDbg and run !analyze -v."
---

# Decoding Windows Error Codes: HRESULTs, NTSTATUS and Stop Codes

Windows Update fails with `0x80070005`. A script logs `-2147024891`. An installer says "Error 5". Event Viewer shows `0xC0000022`. A server blue-screens with `DPC_WATCHDOG_VIOLATION`.

Four of those five are the same problem: **access denied**. Windows error codes look random, but they follow a structure. Once you can read it, most codes tell you where the error came from and roughly what went wrong before you search for anything.

> **Look up any code:** The free [Windows Error Code & BSOD Translator](https://techieshelp.com/apps/windows-error-translator) decodes hex codes, negative decimals, Win32 numbers and stop codes, explains likely causes and gives you commands to check each one. It works offline in your browser.

## The three kinds of Windows error code

### Win32 error codes

Small numbers from the Windows API: `5` (`ERROR_ACCESS_DENIED`), `2` (`ERROR_FILE_NOT_FOUND`), `1326` (logon failure: unknown user name or bad password), `1722` (RPC server unavailable). They're what `net helpmsg` and `GetLastError` return.

### HRESULTs

32-bit values used by COM, .NET, Windows Update, PowerShell and most modern Windows components. They're written in hex, and they have a structure:

```text
0x80070005
  │ └┬┘└┬─┘
  │  │  └── code: 0x0005 (5)
  │  └───── facility: 0x007 (Win32)
  └──────── severity: 8 = failure
```

- **Severity:** a top bit of 1 (shown as `8` in the first hex digit) means failure.
- **Facility:** which part of Windows the error came from. `7` is Win32, `4` is COM interfaces (ITF), `0x24` is Windows Update, `0x19` is HTTP, and so on.
- **Code:** the specific error within that facility.

### NTSTATUS

Kernel and driver status codes, usually starting `0xC` for errors: `0xC0000022` (`STATUS_ACCESS_DENIED`), `0xC000006D` (logon failure), `0xC0000005` (access violation, a crashing program). You'll see them in security event logs, driver errors and blue screens.

## The 0x8007 trick

Any HRESULT starting **`0x8007`** is a **Win32 error wrapped in an HRESULT**. Take the last four hex digits and convert them to decimal to get the Win32 code:

| HRESULT | Win32 code | Meaning |
|---|---|---|
| `0x80070002` | 2 | File not found |
| `0x80070005` | 5 | Access denied |
| `0x80070020` | 32 | File in use by another process |
| `0x80070070` | 112 | Not enough disk space |
| `0x800704C7` | 1223 | Operation cancelled by the user |
| `0x80070643` | 1603 | Fatal error during installation (MSI) |

So the Windows Update error `0x80070070` simply means the disk is full.

## Why some codes are negative

HRESULTs are 32-bit values with the top bit set for failures. Software that prints them as **signed integers**, including many .NET and PowerShell logs, shows them as **negative numbers**:

```text
-2147024891  =  0x80070005  =  Access denied
-2147023174  =  0x800706BA  =  RPC server unavailable (1722)
```

To convert in PowerShell:

```powershell
'0x{0:X8}' -f -2147024891      # → 0x80070005
```

## Let Windows tell you

Windows can translate most codes itself:

```powershell
certutil -error 0x80070005
net helpmsg 5
[ComponentModel.Win32Exception]::new(5).Message
```

`certutil -error` works for Win32, HRESULT and many NTSTATUS codes, on any Windows machine.

## Common culprits behind common codes

**Access denied (`0x80070005`, `0xC0000022`, error 5):**

- The process isn't running elevated.
- NTFS or share permissions are missing.
- Antivirus, EDR or AppLocker / WDAC is blocking the action.
- A file is owned by TrustedInstaller or another account.

**RPC server unavailable (`0x800706BA`, 1722):**

- A firewall is blocking TCP 135 or the dynamic RPC range (49152–65535).
- The target service isn't running.
- DNS resolves the name to the wrong IP.

**Windows Update and servicing errors:**

```powershell
DISM /Online /Cleanup-Image /RestoreHealth
sfc /scannow
```

These repair the component store and system files, which fixes many `0x800f` and `0x8007` update failures.

## Blue screens (stop codes)

A blue screen shows a **stop code**, such as `IRQL_NOT_LESS_OR_EQUAL`, `DPC_WATCHDOG_VIOLATION`, `CRITICAL_PROCESS_DIED` or `PAGE_FAULT_IN_NONPAGED_AREA`, and sometimes the name of the driver involved.

To find the culprit:

1. **Check the stop screen and the System event log** (event ID 1001, BugCheck) for a named `.sys` file.
2. **Open the minidump** from `C:\Windows\Minidump` in **WinDbg** and run `!analyze -v`. It usually names the faulting module. Kernel and complete dumps go to `C:\Windows\Memory.dmp` instead.
3. **Look at what changed:** a new driver, firmware, Windows update or security agent.
4. **Update or roll back** the driver, and check firmware and BIOS versions.

Most blue screens on stable servers are caused by **third-party drivers**: storage, network, antivirus and EDR, backup filter drivers or virtualisation tools. Hardware faults, especially memory, are the next most common.

**`UNMOUNTABLE_BOOT_VOLUME` (0xED)** is different: Windows couldn't mount its own boot volume, usually because the disk is failing. Boot into the Windows Recovery Environment and run Startup Repair, then `chkdsk /r` and `bootrec` from its command prompt. If those don't fix it, check the disk with the vendor's diagnostics ([Microsoft's bug check 0xED page](https://learn.microsoft.com/en-us/windows-hardware/drivers/debugger/bug-check-0xed--unmountable-boot-volume)).

## How the Windows Error Code & BSOD Translator helps

The [Windows Error Code & BSOD Translator](https://techieshelp.com/apps/windows-error-translator) speeds up the first step of troubleshooting:

- **Any format:** paste a hex code, a negative decimal from a log, a Win32 number, a stop code or just words from the message.
- **Decodes the structure:** splits any HRESULT or NTSTATUS into severity, facility and code, and unwraps Win32 errors hidden inside `0x8007xxxx`.
- **Causes and commands:** likely causes and copyable commands to check each one, from DISM to Kerberos SPNs.
- **Works offline:** the whole database is in the page. Nothing you type is sent anywhere.

## Decode first, search second

Before you paste an error code into a search engine and read ten forum threads, decode it. Knowing it's "access denied from Win32" narrows the search, and often makes it unnecessary.

**[Open the Windows Error Code & BSOD Translator →](https://techieshelp.com/apps/windows-error-translator)**

Checking whether a port is blocked? Use the [Port & Protocol Lookup](https://techieshelp.com/apps/port-lookup). Sharing logs with Microsoft support? Clean them first with the [Log & Config Sanitizer](https://techieshelp.com/apps/log-sanitizer).
