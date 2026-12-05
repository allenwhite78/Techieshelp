/** Important Windows event IDs: what they mean, what to look for, and where they're logged. */

export type Ev = {
  id: number
  log: string // Security, System, Application, or a channel name
  provider?: string
  title: string
  meaning: string
  watch?: string // what to look for / why it matters
  tags: string[] // logons, accounts, groups, kerberos, policy, process, services, tasks, audit, system, disk, updates, apps, rdp, powershell, defender, network, files
  severity?: 'high' | 'medium' | 'info'
}

export const EVENTS: Ev[] = [
  // Logons
  { id: 4624, log: 'Security', title: 'An account successfully logged on', meaning: 'Successful logon. The Logon Type field says how (2 interactive, 3 network, 10 RDP…).', watch: 'Type 10 (RDP) or 3 from unexpected IPs; logons outside working hours; service accounts logging on interactively.', tags: ['logons'], severity: 'info' },
  { id: 4625, log: 'Security', title: 'An account failed to log on', meaning: 'Failed logon. The Status and Sub Status codes say why.', watch: 'Many failures for one account (brute force) or one failure each for many accounts (password spray).', tags: ['logons'], severity: 'medium' },
  { id: 4634, log: 'Security', title: 'An account was logged off', meaning: 'Logon session ended. Match with 4624 by Logon ID to get session length.', tags: ['logons'], severity: 'info' },
  { id: 4647, log: 'Security', title: 'User initiated logoff', meaning: 'The user chose to sign out (interactive sessions).', tags: ['logons'], severity: 'info' },
  { id: 4648, log: 'Security', title: 'A logon was attempted using explicit credentials', meaning: 'Someone used different credentials, e.g. runas or mapping a drive as another user.', watch: 'Common in lateral movement; check the target server and account.', tags: ['logons'], severity: 'medium' },
  { id: 4672, log: 'Security', title: 'Special privileges assigned to new logon', meaning: 'An admin-equivalent account logged on (it got sensitive privileges such as SeDebugPrivilege).', watch: 'Admin logons on workstations or by unexpected accounts.', tags: ['logons', 'accounts'], severity: 'medium' },
  { id: 4740, log: 'Security', title: 'A user account was locked out', meaning: 'Lockout threshold reached. Logged on the domain controller holding the PDC emulator role; Caller Computer Name shows the source.', watch: 'Repeated lockouts: stale credentials on a phone, mapped drive, scheduled task or service.', tags: ['accounts', 'logons'], severity: 'medium' },
  { id: 4767, log: 'Security', title: 'A user account was unlocked', meaning: 'An account was unlocked, by an admin or tool.', tags: ['accounts'], severity: 'info' },
  { id: 4778, log: 'Security', title: 'A session was reconnected to a Window Station', meaning: 'An RDP or console session was reconnected; includes the client name and IP.', tags: ['logons', 'rdp'], severity: 'info' },
  { id: 4779, log: 'Security', title: 'A session was disconnected from a Window Station', meaning: 'An RDP or console session was disconnected (not logged off).', tags: ['logons', 'rdp'], severity: 'info' },
  { id: 4800, log: 'Security', title: 'The workstation was locked', meaning: 'Screen locked.', tags: ['logons'], severity: 'info' },
  { id: 4801, log: 'Security', title: 'The workstation was unlocked', meaning: 'Screen unlocked.', tags: ['logons'], severity: 'info' },
  { id: 4964, log: 'Security', title: 'Special groups have been assigned to a new logon', meaning: 'A member of a group you listed as “special” logged on.', tags: ['logons', 'groups'], severity: 'medium' },
  // Kerberos and NTLM
  { id: 4768, log: 'Security', title: 'A Kerberos authentication ticket (TGT) was requested', meaning: 'Domain logon on a domain controller. Result code 0x0 is success.', watch: 'Result 0x6 (unknown user) in volume suggests user enumeration; pre-authentication type 0 can mean AS-REP roasting.', tags: ['kerberos', 'logons'], severity: 'info' },
  { id: 4769, log: 'Security', title: 'A Kerberos service ticket was requested', meaning: 'A ticket for a service (SPN) was issued.', watch: 'Many requests with ticket encryption type 0x17 (RC4) for different services from one user can indicate Kerberoasting.', tags: ['kerberos'], severity: 'info' },
  { id: 4771, log: 'Security', title: 'Kerberos pre-authentication failed', meaning: 'Usually a wrong password at domain logon (failure code 0x18).', watch: 'Same spray and brute-force patterns as 4625, but at the domain controller.', tags: ['kerberos', 'logons'], severity: 'medium' },
  { id: 4776, log: 'Security', title: 'The computer attempted to validate the credentials for an account', meaning: 'NTLM authentication checked by a domain controller (or locally). Error code 0xC000006A is a wrong password.', watch: 'NTLM where you expect Kerberos; failures from unknown workstations.', tags: ['logons', 'kerberos'], severity: 'info' },
  // Accounts and groups
  { id: 4720, log: 'Security', title: 'A user account was created', meaning: 'New user account, with who created it.', watch: 'Accounts created outside your joiners process, especially followed by group additions.', tags: ['accounts'], severity: 'medium' },
  { id: 4722, log: 'Security', title: 'A user account was enabled', meaning: 'A disabled account was enabled.', watch: 'Old or leaver accounts being re-enabled.', tags: ['accounts'], severity: 'medium' },
  { id: 4723, log: 'Security', title: 'An attempt was made to change an account’s password', meaning: 'A user changed their own password.', tags: ['accounts'], severity: 'info' },
  { id: 4724, log: 'Security', title: 'An attempt was made to reset an account’s password', meaning: 'Someone reset another account’s password.', watch: 'Resets of admin or service accounts.', tags: ['accounts'], severity: 'medium' },
  { id: 4725, log: 'Security', title: 'A user account was disabled', meaning: 'Account disabled.', tags: ['accounts'], severity: 'info' },
  { id: 4726, log: 'Security', title: 'A user account was deleted', meaning: 'Account deleted.', tags: ['accounts'], severity: 'medium' },
  { id: 4738, log: 'Security', title: 'A user account was changed', meaning: 'Account properties changed; changed attributes are listed.', watch: '“Password not required” or “Don’t require Kerberos preauthentication” being set.', tags: ['accounts'], severity: 'info' },
  { id: 4781, log: 'Security', title: 'The name of an account was changed', meaning: 'Account renamed.', tags: ['accounts'], severity: 'info' },
  { id: 4728, log: 'Security', title: 'A member was added to a security-enabled global group', meaning: 'Domain global group membership added, e.g. Domain Admins.', watch: 'Additions to Domain Admins, Enterprise Admins or other privileged groups.', tags: ['groups'], severity: 'high' },
  { id: 4729, log: 'Security', title: 'A member was removed from a security-enabled global group', meaning: 'Global group membership removed.', tags: ['groups'], severity: 'info' },
  { id: 4732, log: 'Security', title: 'A member was added to a security-enabled local group', meaning: 'Local or domain-local group membership added, e.g. the local Administrators group.', watch: 'Additions to Administrators, Remote Desktop Users or Backup Operators.', tags: ['groups'], severity: 'high' },
  { id: 4733, log: 'Security', title: 'A member was removed from a security-enabled local group', meaning: 'Local group membership removed.', tags: ['groups'], severity: 'info' },
  { id: 4756, log: 'Security', title: 'A member was added to a security-enabled universal group', meaning: 'Universal group membership added, e.g. Enterprise Admins or Schema Admins.', tags: ['groups'], severity: 'high' },
  { id: 4798, log: 'Security', title: 'A user’s local group membership was enumerated', meaning: 'Something listed which local groups a user is in.', watch: 'Bursts from unusual processes can indicate reconnaissance.', tags: ['groups', 'accounts'], severity: 'info' },
  { id: 4799, log: 'Security', title: 'A security-enabled local group membership was enumerated', meaning: 'Something listed the members of a local group, e.g. Administrators.', tags: ['groups'], severity: 'info' },
  // Policy and audit
  { id: 1102, log: 'Security', provider: 'Microsoft-Windows-Eventlog', title: 'The audit log was cleared', meaning: 'Someone cleared the Security log.', watch: 'Always investigate: attackers clear logs to hide activity.', tags: ['audit'], severity: 'high' },
  { id: 4719, log: 'Security', title: 'System audit policy was changed', meaning: 'Audit settings changed.', watch: 'Auditing being turned off.', tags: ['audit', 'policy'], severity: 'high' },
  { id: 4739, log: 'Security', title: 'Domain Policy was changed', meaning: 'Domain password, lockout or Kerberos policy changed.', tags: ['policy'], severity: 'medium' },
  { id: 4616, log: 'Security', title: 'The system time was changed', meaning: 'Clock changed (outside normal time sync).', watch: 'Manual changes can be used to confuse timelines or break Kerberos.', tags: ['audit', 'system'], severity: 'medium' },
  { id: 4657, log: 'Security', title: 'A registry value was modified', meaning: 'Logged when registry auditing (SACL) is set on the key.', tags: ['audit', 'files'], severity: 'info' },
  { id: 4663, log: 'Security', title: 'An attempt was made to access an object', meaning: 'File, folder or registry access, when object access auditing is on for it.', tags: ['files', 'audit'], severity: 'info' },
  { id: 4662, log: 'Security', title: 'An operation was performed on an object', meaning: 'Directory service object accessed (with DS Access auditing).', watch: 'Replication rights (DS-Replication-Get-Changes) used by non-DC accounts can indicate DCSync.', tags: ['audit', 'accounts'], severity: 'medium' },
  { id: 5136, log: 'Security', title: 'A directory service object was modified', meaning: 'An Active Directory object attribute changed, with old and new values (needs Directory Service Changes auditing).', watch: 'Changes to GPOs, AdminSDHolder or privileged groups.', tags: ['audit', 'policy', 'accounts'], severity: 'medium' },
  { id: 5140, log: 'Security', title: 'A network share object was accessed', meaning: 'A share was accessed (once per session).', watch: 'Access to ADMIN$ or C$ from workstations.', tags: ['files', 'network'], severity: 'info' },
  { id: 5145, log: 'Security', title: 'A network share object was checked to see whether client can be granted desired access', meaning: 'Detailed file share access (noisy).', tags: ['files', 'network'], severity: 'info' },
  // Processes, services, tasks
  { id: 4688, log: 'Security', title: 'A new process has been created', meaning: 'Process start, with parent process; the command line is included if that policy is enabled.', watch: 'Office apps launching cmd.exe or powershell.exe; encoded PowerShell; tools run from Temp folders.', tags: ['process'], severity: 'info' },
  { id: 4697, log: 'Security', title: 'A service was installed in the system', meaning: 'New service installed (Security log version of 7045).', watch: 'Services running from user-writable paths or with random names.', tags: ['services'], severity: 'high' },
  { id: 4698, log: 'Security', title: 'A scheduled task was created', meaning: 'New scheduled task, with its XML definition.', watch: 'Tasks running scripts or binaries from Temp, AppData or ProgramData: common persistence.', tags: ['tasks'], severity: 'medium' },
  { id: 4699, log: 'Security', title: 'A scheduled task was deleted', meaning: 'Scheduled task removed.', tags: ['tasks'], severity: 'info' },
  { id: 4702, log: 'Security', title: 'A scheduled task was updated', meaning: 'Scheduled task changed.', tags: ['tasks'], severity: 'info' },
  { id: 7045, log: 'System', provider: 'Service Control Manager', title: 'A service was installed in the system', meaning: 'New service installed, with its path and account.', watch: 'PsExec (PSEXESVC) and remote-admin tools you don’t use; services from Temp folders.', tags: ['services'], severity: 'high' },
  { id: 7034, log: 'System', provider: 'Service Control Manager', title: 'A service terminated unexpectedly', meaning: 'A service crashed.', tags: ['services'], severity: 'medium' },
  { id: 7036, log: 'System', provider: 'Service Control Manager', title: 'A service entered the running or stopped state', meaning: 'Service started or stopped.', tags: ['services'], severity: 'info' },
  { id: 7040, log: 'System', provider: 'Service Control Manager', title: 'The start type of a service was changed', meaning: 'A service changed between automatic, manual and disabled.', watch: 'Security tools (Defender, backup agents) being disabled.', tags: ['services'], severity: 'medium' },
  { id: 7000, log: 'System', provider: 'Service Control Manager', title: 'A service failed to start', meaning: 'Service couldn’t start; the error is included.', tags: ['services'], severity: 'medium' },
  { id: 7009, log: 'System', provider: 'Service Control Manager', title: 'A timeout was reached while waiting for a service to connect', meaning: 'Service didn’t start within 30 seconds.', tags: ['services'], severity: 'medium' },
  { id: 7031, log: 'System', provider: 'Service Control Manager', title: 'A service terminated unexpectedly and recovery was taken', meaning: 'A service crashed and its recovery action (restart) ran.', tags: ['services'], severity: 'medium' },
  // System and hardware
  { id: 41, log: 'System', provider: 'Microsoft-Windows-Kernel-Power', title: 'The system rebooted without cleanly shutting down first', meaning: 'Unexpected restart: power loss, hard hang, or a blue screen. BugcheckCode is non-zero if it was a crash.', tags: ['system'], severity: 'high' },
  { id: 1074, log: 'System', provider: 'User32', title: 'A process initiated a restart or shutdown', meaning: 'Who or what restarted the machine, and why (Windows Update, user, installer).', tags: ['system'], severity: 'info' },
  { id: 6005, log: 'System', provider: 'EventLog', title: 'The Event log service was started', meaning: 'Effectively “the computer started”.', tags: ['system'], severity: 'info' },
  { id: 6006, log: 'System', provider: 'EventLog', title: 'The Event log service was stopped', meaning: 'Clean shutdown.', tags: ['system'], severity: 'info' },
  { id: 6008, log: 'System', provider: 'EventLog', title: 'The previous system shutdown was unexpected', meaning: 'Logged at the next boot after a crash or power loss.', tags: ['system'], severity: 'high' },
  { id: 1001, log: 'System', provider: 'Microsoft-Windows-WER-SystemErrorReporting', title: 'The computer has rebooted from a bugcheck', meaning: 'Blue screen: the stop code and where the dump was saved.', tags: ['system'], severity: 'high' },
  { id: 104, log: 'System', provider: 'Microsoft-Windows-Eventlog', title: 'An event log was cleared', meaning: 'A log other than Security was cleared.', watch: 'Investigate, as with 1102.', tags: ['audit'], severity: 'high' },
  { id: 7, log: 'System', provider: 'disk', title: 'The device has a bad block', meaning: 'Disk read error at a bad sector.', watch: 'Back up and plan to replace the disk.', tags: ['disk'], severity: 'high' },
  { id: 51, log: 'System', provider: 'disk', title: 'An error was detected during a paging operation', meaning: 'I/O error on a disk; can be the disk, cable, controller or SAN path.', tags: ['disk'], severity: 'high' },
  { id: 129, log: 'System', provider: 'storahci / storport', title: 'Reset to device was issued', meaning: 'The storage driver timed out and reset the device.', watch: 'Storage latency, failing disks or SAN problems.', tags: ['disk'], severity: 'medium' },
  { id: 153, log: 'System', provider: 'disk', title: 'The IO operation was retried', meaning: 'A disk I/O had to be retried.', tags: ['disk'], severity: 'medium' },
  { id: 55, log: 'System', provider: 'Ntfs', title: 'A corruption was discovered in the file system structure', meaning: 'NTFS corruption; run chkdsk.', tags: ['disk', 'files'], severity: 'high' },
  { id: 10016, log: 'System', provider: 'DistributedCOM', title: 'DCOM permission settings do not grant Local Activation permission', meaning: 'Very common and almost always harmless; Microsoft says these can be ignored.', tags: ['system', 'apps'], severity: 'info' },
  { id: 5719, log: 'System', provider: 'NETLOGON', title: 'This computer was not able to set up a secure session with a domain controller', meaning: 'Couldn’t reach a domain controller (often briefly at boot, before the network is up).', watch: 'If persistent: DNS, firewall or a broken computer account trust.', tags: ['network', 'logons'], severity: 'medium' },
  { id: 1129, log: 'System', provider: 'Microsoft-Windows-GroupPolicy', title: 'The processing of Group Policy failed because of lack of network connectivity to a domain controller', meaning: 'Group Policy couldn’t reach a DC.', tags: ['policy', 'network'], severity: 'medium' },
  { id: 1030, log: 'System', provider: 'Microsoft-Windows-GroupPolicy', title: 'The processing of Group Policy failed', meaning: 'Group Policy processing failed; run gpresult /h for detail.', tags: ['policy'], severity: 'medium' },
  // Updates and apps
  { id: 19, log: 'System', provider: 'Microsoft-Windows-WindowsUpdateClient', title: 'Installation successful', meaning: 'An update installed.', tags: ['updates'], severity: 'info' },
  { id: 20, log: 'System', provider: 'Microsoft-Windows-WindowsUpdateClient', title: 'Installation failure', meaning: 'An update failed to install; the error code is included.', tags: ['updates'], severity: 'medium' },
  { id: 43, log: 'System', provider: 'Microsoft-Windows-WindowsUpdateClient', title: 'Installation started', meaning: 'An update began installing.', tags: ['updates'], severity: 'info' },
  { id: 1000, log: 'Application', provider: 'Application Error', title: 'Application crash', meaning: 'An application crashed: faulting module and exception code.', tags: ['apps'], severity: 'medium' },
  { id: 1002, log: 'Application', provider: 'Application Hang', title: 'Application hang', meaning: 'An application stopped responding and was closed.', tags: ['apps'], severity: 'medium' },
  { id: 1026, log: 'Application', provider: '.NET Runtime', title: 'Unhandled .NET exception', meaning: 'A .NET application crashed, with the exception and stack.', tags: ['apps'], severity: 'medium' },
  { id: 11707, log: 'Application', provider: 'MsiInstaller', title: 'Installation completed successfully', meaning: 'An MSI package installed.', tags: ['apps', 'updates'], severity: 'info' },
  { id: 11724, log: 'Application', provider: 'MsiInstaller', title: 'Removal completed successfully', meaning: 'An MSI package was uninstalled.', tags: ['apps'], severity: 'info' },
  { id: 1033, log: 'Application', provider: 'MsiInstaller', title: 'Windows Installer installed the product', meaning: 'Install result with the exit status (0 is success).', tags: ['apps'], severity: 'info' },
  // RDP
  { id: 1149, log: 'Microsoft-Windows-TerminalServices-RemoteConnectionManager/Operational', title: 'User authentication succeeded (RDP)', meaning: 'Network-level authentication for an RDP connection succeeded, with the source IP. It doesn’t prove a full logon.', tags: ['rdp', 'logons'], severity: 'info' },
  { id: 21, log: 'Microsoft-Windows-TerminalServices-LocalSessionManager/Operational', title: 'Remote Desktop session logon succeeded', meaning: 'RDP session logon, with source address.', tags: ['rdp', 'logons'], severity: 'info' },
  { id: 24, log: 'Microsoft-Windows-TerminalServices-LocalSessionManager/Operational', title: 'Remote Desktop session has been disconnected', meaning: 'RDP session disconnected.', tags: ['rdp'], severity: 'info' },
  { id: 25, log: 'Microsoft-Windows-TerminalServices-LocalSessionManager/Operational', title: 'Remote Desktop session reconnection succeeded', meaning: 'RDP session reconnected.', tags: ['rdp'], severity: 'info' },
  // PowerShell
  { id: 4104, log: 'Microsoft-Windows-PowerShell/Operational', title: 'Script block logging', meaning: 'The PowerShell code that ran, de-obfuscated (needs script block logging enabled; suspicious blocks are logged anyway).', watch: 'Invoke-Expression with downloaded strings, encoded commands, AMSI bypasses, credential dumping.', tags: ['powershell', 'process'], severity: 'medium' },
  { id: 4103, log: 'Microsoft-Windows-PowerShell/Operational', title: 'Module logging (pipeline execution)', meaning: 'Commands and parameters from modules you chose to log.', tags: ['powershell'], severity: 'info' },
  { id: 400, log: 'Windows PowerShell', title: 'Engine state changed to Available', meaning: 'A PowerShell session started; HostApplication shows the command line, including the version requested.', watch: 'HostApplication with -Version 2 (downgrade to avoid logging) or -EncodedCommand.', tags: ['powershell'], severity: 'info' },
  // Defender and firewall
  { id: 1116, log: 'Microsoft-Windows-Windows Defender/Operational', title: 'Malware detected', meaning: 'Microsoft Defender Antivirus found malware or potentially unwanted software.', tags: ['defender'], severity: 'high' },
  { id: 1117, log: 'Microsoft-Windows-Windows Defender/Operational', title: 'Action taken to protect the system', meaning: 'Defender quarantined or removed a threat.', tags: ['defender'], severity: 'medium' },
  { id: 5001, log: 'Microsoft-Windows-Windows Defender/Operational', title: 'Real-time protection was disabled', meaning: 'Real-time protection turned off.', watch: 'Investigate unless it was a planned change.', tags: ['defender'], severity: 'high' },
  { id: 5007, log: 'Microsoft-Windows-Windows Defender/Operational', title: 'Defender configuration changed', meaning: 'A Defender setting changed, e.g. an exclusion added.', watch: 'New exclusions for paths, processes or extensions.', tags: ['defender'], severity: 'medium' },
  { id: 5156, log: 'Security', title: 'The Windows Filtering Platform has permitted a connection', meaning: 'Allowed network connection, with process and addresses (very noisy; needs Filtering Platform auditing).', tags: ['network'], severity: 'info' },
  { id: 5157, log: 'Security', title: 'The Windows Filtering Platform has blocked a connection', meaning: 'Firewall blocked a connection.', tags: ['network'], severity: 'info' },
]

export const TAG_LABEL: Record<string, string> = {
  logons: 'Logons', accounts: 'Accounts', groups: 'Groups', kerberos: 'Kerberos & NTLM', policy: 'Policy', audit: 'Audit & tampering', process: 'Processes', services: 'Services',
  tasks: 'Scheduled tasks', system: 'Startup & crashes', disk: 'Disk', updates: 'Updates & installs', apps: 'Applications', rdp: 'Remote Desktop', powershell: 'PowerShell',
  defender: 'Defender', network: 'Network', files: 'Files & shares',
}

export const LOGON_TYPES: Record<number, string> = {
  2: 'Interactive (at the keyboard)', 3: 'Network (file shares, most remote tools)', 4: 'Batch (scheduled tasks)', 5: 'Service', 7: 'Unlock',
  8: 'Network cleartext (e.g. IIS Basic auth)', 9: 'New credentials (runas /netonly)', 10: 'Remote interactive (Remote Desktop)', 11: 'Cached interactive (domain logon without a DC)',
}

/** Status / Sub Status codes in 4625 and 4776. */
export const FAILURE_CODES: Record<string, string> = {
  '0xC000006A': 'Wrong password',
  '0xC0000064': 'User name doesn’t exist',
  '0xC000006D': 'Bad user name or password (generic; see Sub Status)',
  '0xC000006E': 'Account restriction (see Sub Status)',
  '0xC000006F': 'Logon outside permitted hours',
  '0xC0000070': 'Logon from a workstation the account isn’t allowed to use',
  '0xC0000071': 'Password expired',
  '0xC0000072': 'Account disabled',
  '0xC0000193': 'Account expired',
  '0xC0000224': 'User must change password at next logon',
  '0xC0000234': 'Account locked out',
  '0xC000015B': 'User not granted this logon type on this machine',
  '0xC0000133': 'Clock out of sync with the domain controller',
  '0xC0000413': 'Authentication firewall: not allowed to authenticate to this machine',
}

/** Failure codes in 4771 (and 4768). */
export const KERBEROS_CODES: Record<string, string> = {
  '0x6': 'Client not found (bad user name)', '0x12': 'Account disabled, expired or locked out', '0x17': 'Password expired',
  '0x18': 'Pre-authentication failed (wrong password)', '0x25': 'Clock skew too great', '0x1F': 'Integrity check failed',
}
