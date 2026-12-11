/**
 * G2: Two-tier AD CS public key infrastructure (deploy). Sources checked 11 Dec 2026 against Microsoft Learn: the
 * Test Lab Guide “Deploying an AD CS Two-Tier PKI Hierarchy” (CAPolicy.inf for a standalone root and an enterprise
 * subordinate, saved as ANSI .inf; offline root with no delta CRL; CRL and AIA publication URLs and periods with
 * certutil -setreg; DSConfigDN; certutil -crl; copying the root certificate and CRL by removable media;
 * certutil -dspublish; submitting, resubmitting and retrieving the subordinate request on the root; certutil
 * -installcert; the pki share and IIS virtual directory with Allow double escaping for delta CRLs; certsvc won’t start if
 * it can’t find its parent’s CRL; the lab isn’t a best-practice design), Install-AdcsCertificationAuthority (CAType
 * values, -HashAlgorithmName SHA256 example, -KeyLength, -ValidityPeriod and -ValidityPeriodUnits for roots only,
 * -OutputCertRequestFile, Enterprise Admins for an enterprise CA), and certutil.
 */
import type { GuideSeed } from '.'

const S = {
  lab: { title: 'Test Lab Guide: Deploying an AD CS Two-Tier PKI Hierarchy', url: 'https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/hh831348(v=ws.11)' },
  install: { title: 'Install-AdcsCertificationAuthority', url: 'https://learn.microsoft.com/en-us/powershell/module/adcsdeployment/install-adcscertificationauthority' },
  certutil: { title: 'certutil', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certutil' },
  certreq: { title: 'certreq', url: 'https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/certreq_1' },
}

export const adCsTwoTierPki: GuideSeed = {
  slug: 'ad-cs-two-tier-pki',
  title: 'Two-tier AD CS public key infrastructure',
  summary: 'Build a two-tier Active Directory Certificate Services PKI: an offline standalone root CA that only ever signs the issuing CA, and an online enterprise issuing CA that hands out certificates in your domain. Covers CAPolicy.inf, SHA-256 keys, a web location for CRLs and CA certificates, publishing the root to Active Directory, signing the issuing CA by removable media, and the CRL calendar that keeps it all working.',
  outcome: 'By the end a powered-off root CA anchors trust, an enterprise issuing CA is ready to issue certificates, every computer in the domain trusts the root, and revocation lists are reachable over HTTP.',
  inShort: 'To build a two-tier AD CS PKI, first create a web location (http://pki…) for CRLs and CA certificates. Install a standalone root CA on a non-domain-joined server with a CAPolicy.inf that disables delta CRLs, set its CRL and AIA URLs with certutil -setreg, publish its CRL, and carry the root certificate and CRL to the domain by removable media. Publish the root to Active Directory with certutil -dspublish, install an enterprise subordinate CA that writes a request file, sign it on the root, install it with certutil -installcert, configure its own URLs and CRL periods, then shut the root down and diary its CRL renewal.',
  keyPoints: [
    { point: 'The root CA stays offline and only signs the issuing CA’s certificate.' },
    { point: 'Decide the CRL and AIA URLs before installing anything: they’re baked into every certificate.' },
    { point: 'The root’s CRL must be renewed before it expires, or certificate validation fails across the estate.' },
    { point: 'Use SHA-256 and a modern key storage provider; Microsoft’s old lab uses SHA-1.' },
    { point: 'If a CA can’t reach its parent’s CRL, its service won’t start.' },
  ],
  guideType: 'deploy',
  category: 'windows-server',
  vendors: ['microsoft'],
  product: 'Active Directory Certificate Services',
  difficulty: 'advanced',
  timeMinutes: 180,
  costNote: 'AD CS comes with Windows Server; you need Windows Server licences for the two CA servers (an HSM, if used, is extra)',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Windows Server 2019, 2022 and 2025 (December 2026)',
  licences: 'Windows Server licences for the root and issuing CA servers.',
  roles: [{ role: 'Local Administrator on the offline root CA' }, { role: 'Enterprise Admins for installing the enterprise issuing CA and publishing the root to Active Directory' }],
  prerequisites: [
    { item: 'A standalone (workgroup) Windows Server for the root CA ({{rootServer}}), never joined to the domain or the network after setup.' },
    { item: 'A domain-joined Windows Server for the issuing CA ({{issuingServer}}), with IIS for the web location.' },
    { item: 'A DNS name for the web location ({{pkiUrl}}) pointing at {{issuingServer}}, reachable by every client.' },
    { item: 'Removable media to carry files between the root and the domain, and a safe place to store it.' },
  ],
  blastRadius: 'Every computer in the forest trusts the root once it’s published to Active Directory. CRL or URL mistakes affect every certificate the PKI issues.',
  productionWarning: 'The URLs you set are written into certificates and can’t be changed in certificates already issued. Agree the DNS name and paths first, and plan the root CA’s CRL renewals for its lifetime.',
  sceneSlug: 'guide-ad-cs-pki',
  variables: [
    { key: 'rootServer', label: 'Root CA server', default: 'ROOTCA01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'rootCaName', label: 'Root CA common name', default: 'Contoso Root CA', pattern: '^[A-Za-z0-9 ._-]{3,64}$' },
    { key: 'issuingServer', label: 'Issuing CA server', default: 'PKI01', pattern: '^[A-Za-z0-9-]{1,15}$' },
    { key: 'issuingCaName', label: 'Issuing CA common name', default: 'Contoso Issuing CA 1', pattern: '^[A-Za-z0-9 ._-]{3,64}$' },
    { key: 'pkiUrl', label: 'CRL and AIA web location', default: 'http://pki.contoso.example/pki', pattern: '^https?://[a-z0-9.-]+(/[A-Za-z0-9._-]+)*$' },
    { key: 'configDn', label: 'Forest configuration DN', default: 'CN=Configuration,DC=contoso,DC=example', pattern: '^CN=Configuration(,DC=[A-Za-z0-9-]+)+$' },
    { key: 'domainNetbios', label: 'Domain NetBIOS name', default: 'CONTOSO', pattern: '^[A-Z0-9-]{1,15}$' },
  ],
  steps: [
    {
      key: 'web',
      title: 'Create the web location for CRLs and CA certificates',
      diagramFocus: ['web'],
      why: 'Clients download CRLs and CA certificates from here to check every certificate, so it has to exist before either CA.',
      powershell: 'New-Item -Path C:\\pki -ItemType Directory\nNew-SmbShare -Name pki -Path C:\\pki -FullAccess SYSTEM,"{{domainNetbios}}\\Domain Admins" -ChangeAccess "{{domainNetbios}}\\Cert Publishers"',
      portal: {
        breadcrumb: [{ item: 'IIS Manager on {{issuingServer}}' }, { item: 'Default Web Site' }, { item: 'Add Virtual Directory' }],
        settings: [
          { setting: 'Alias / physical path', value: 'pki → C:\\pki' },
          { setting: 'Request Filtering → Edit Feature Settings', value: 'Allow double escaping (delta CRL file names contain +)' },
          { setting: 'NTFS on C:\\pki', value: 'Cert Publishers: Modify' },
        ],
      },
      verify: { expected: 'A test file in C:\\pki opens in a browser at {{pkiUrl}}/ from a client.' },
      rollback: 'Remove the virtual directory and share.',
      sources: [S.lab],
    },
    {
      key: 'root',
      title: 'Install the offline root CA',
      diagramFocus: ['root'],
      why: 'A standalone root that never joins the network can’t be attacked over it. Its CAPolicy.inf turns off delta CRLs and default templates.',
      powershell: 'Set-Content -Path C:\\Windows\\CAPolicy.inf -Encoding Ascii -Value @(\n  \'[Version]\', \'Signature="$Windows NT$"\',\n  \'[Certsrv_Server]\', \'RenewalKeyLength=4096\', \'RenewalValidityPeriod=Years\', \'RenewalValidityPeriodUnits=20\',\n  \'CRLPeriod=Weeks\', \'CRLPeriodUnits=26\', \'CRLDeltaPeriod=Days\', \'CRLDeltaPeriodUnits=0\', \'LoadDefaultTemplates=0\'\n)\nAdd-WindowsFeature Adcs-Cert-Authority -IncludeManagementTools\nInstall-AdcsCertificationAuthority -CAType StandaloneRootCA -CACommonName "{{rootCaName}}" -KeyLength 4096 -HashAlgorithmName SHA256 -CryptoProviderName "RSA#Microsoft Software Key Storage Provider" -ValidityPeriod Years -ValidityPeriodUnits 20',
      watchOut: 'CAPolicy.inf must be saved as ANSI with the .inf extension, or it’s silently ignored. Microsoft’s lab uses SHA1 and 2048-bit keys; this guide uses SHA256 and 4096 on purpose.',
      verify: { shell: 'powershell', code: 'certutil -ca.cert C:\\root.cer\ncertutil -dump C:\\root.cer', expected: 'The certificate shows {{rootCaName}} as subject and issuer, a 4096-bit key and sha256RSA.' },
      rollback: 'Uninstall the role and rebuild the server: nothing depends on the root yet.',
      sources: [S.lab, S.install],
    },
    {
      key: 'root-config',
      title: 'Set the root’s URLs and CRL period, then publish its CRL',
      diagramFocus: ['root', 'media'],
      why: 'These URLs go into the issuing CA’s certificate, telling clients where to find the root’s CRL and certificate.',
      powershell: 'certutil -setreg CA\\CRLPublicationURLs "1:C:\\Windows\\system32\\CertSrv\\CertEnroll\\%3%8.crl\\n2:{{pkiUrl}}/%3%8.crl"\ncertutil -setreg CA\\CACertPublicationURLs "2:{{pkiUrl}}/%1_%3%4.crt"\ncertutil -setreg CA\\CRLOverlapPeriodUnits 12\ncertutil -setreg CA\\CRLOverlapPeriod "Hours"\ncertutil -setreg CA\\ValidityPeriodUnits 10\ncertutil -setreg CA\\ValidityPeriod "Years"\ncertutil -setreg CA\\DSConfigDN {{configDn}}\nRestart-Service certsvc\ncertutil -crl\nCopy-Item C:\\Windows\\system32\\CertSrv\\CertEnroll\\*.cr* E:\\',
      watchOut: 'ValidityPeriodUnits 10 caps the issuing CA’s certificate at 10 years. The root’s CRL lasts 26 weeks: it must be republished before then (see the last step).',
      verify: { expected: 'The removable drive (E: here) holds the root’s .crt and .crl files.' },
      rollback: 'Set the values again and rerun certutil -crl.',
      sources: [S.lab, S.certutil],
    },
    {
      key: 'publish',
      title: 'Publish the root to Active Directory and the web location',
      diagramFocus: ['ad', 'web', 'media'],
      why: 'Publishing to Active Directory makes every domain computer trust the root; the web copies let clients fetch them.',
      powershell: 'Copy-Item E:\\*.cr* C:\\pki\\\ncertutil -dspublish -f "C:\\pki\\{{rootServer}}_{{rootCaName}}.crt" RootCA\ncertutil -dspublish -f "C:\\pki\\{{rootCaName}}.crl"',
      watchOut: 'Run this on {{issuingServer}} as an Enterprise Admin. Use the file names that were actually created on the drive.',
      verify: { expected: 'After a Group Policy refresh, a domain computer shows {{rootCaName}} under Trusted Root Certification Authorities, and {{pkiUrl}}/ serves both files.' },
      rollback: 'certutil -viewdelstore to remove the root from the AD RootCA store (before anything is issued).',
      sources: [S.lab, S.certutil],
    },
    {
      key: 'issuing',
      title: 'Install the enterprise issuing CA and sign it on the root',
      diagramFocus: ['issuing', 'root', 'media'],
      why: 'The issuing CA does the day-to-day work; its certificate comes from the root by removable media, so the root never touches the network.',
      powershell: '# On {{issuingServer}} (CAPolicy.inf as for the root, without the CRL lines, RenewalValidityPeriodUnits=5)\nAdd-WindowsFeature Adcs-Cert-Authority -IncludeManagementTools\nInstall-AdcsCertificationAuthority -CAType EnterpriseSubordinateCA -CACommonName "{{issuingCaName}}" -KeyLength 4096 -HashAlgorithmName SHA256 -CryptoProviderName "RSA#Microsoft Software Key Storage Provider" -OutputCertRequestFile E:\\issuing.req\n# On {{rootServer}}\ncertreq -submit E:\\issuing.req\ncertutil -resubmit <RequestId>\ncertreq -retrieve <RequestId> E:\\issuing.crt\n# Back on {{issuingServer}}\ncertutil -installcert E:\\issuing.crt\nStart-Service certsvc',
      watchOut: 'If certsvc won’t start, the issuing CA can’t reach the root’s CRL: check {{pkiUrl}}/ serves it.',
      verify: { shell: 'powershell', code: 'certutil -ping', expected: 'The issuing CA responds, and its certificate chains to {{rootCaName}}.' },
      rollback: 'Uninstall the issuing CA role before it issues anything; revoke its certificate on the root if it was installed.',
      sources: [S.lab, S.install, S.certreq],
    },
    {
      key: 'issuing-config',
      title: 'Set the issuing CA’s URLs and CRL periods',
      diagramFocus: ['issuing', 'web'],
      why: 'Certificates the issuing CA hands out point clients to these locations for revocation checks.',
      powershell: 'certutil -setreg CA\\CRLPublicationURLs "1:C:\\Windows\\system32\\CertSrv\\CertEnroll\\%3%8.crl\\n2:{{pkiUrl}}/%3%8.crl"\ncertutil -setreg CA\\CACertPublicationURLs "2:{{pkiUrl}}/%1_%3%4.crt"\ncertutil -setreg CA\\CRLPeriodUnits 2\ncertutil -setreg CA\\CRLPeriod "Weeks"\ncertutil -setreg CA\\CRLDeltaPeriodUnits 1\ncertutil -setreg CA\\CRLDeltaPeriod "Days"\ncertutil -setreg CA\\CRLOverlapPeriodUnits 12\ncertutil -setreg CA\\CRLOverlapPeriod "Hours"\nRestart-Service certsvc\ncertutil -crl\nCopy-Item C:\\Windows\\system32\\CertSrv\\CertEnroll\\*.cr* C:\\pki\\',
      verify: { shell: 'powershell', code: 'certutil -verify -urlfetch C:\\pki\\<issuing CA certificate>.crt', expected: 'Every CRL and AIA URL is retrieved successfully, with no errors in the chain.' },
      rollback: 'Set the values again, restart certsvc and rerun certutil -crl.',
      sources: [S.lab, S.certutil],
    },
    {
      key: 'offline',
      title: 'Shut down the root and diary its CRL',
      diagramFocus: ['root'],
      why: 'An offline root is only safe if someone remembers to power it up and publish a new CRL before the current one expires.',
      portal: {
        breadcrumb: [{ item: '{{rootServer}}' }],
        settings: [
          { setting: 'After issuing', value: 'Shut down; store the server (or VM files) and media securely' },
          { setting: 'Every few months, before 26 weeks', value: 'Power on, run certutil -crl, copy the new CRL to C:\\pki and certutil -dspublish it, then shut down' },
        ],
      },
      verify: { expected: 'A dated reminder exists well before the root CRL’s Next Update date.' },
      rollback: 'Nothing to undo.',
      sources: [S.lab],
    },
  ],
  teardown: 'Before decommissioning, revoke and stop using every certificate the PKI issued, remove the root from the AD RootCA store, uninstall both CAs and remove the web location.',
  related: {
    tools: ['ssl-certificate-csr-toolkit', 'tls-config-generator', 'dns-record-generator'],
    walkthroughs: ['pki-certificate-chain', 'tls-13-handshake'],
    articles: ['tls-certificates-200-day-validity-san-csr'],
    guides: ['active-directory-new-forest', 'entra-app-secret-certificate-rotation'],
  },
  nextSteps: [
    { label: 'How a certificate chain is checked (walkthrough)', href: '/walkthroughs/pki-certificate-chain' },
  ],
  faqs: [
    { question: 'Why keep the root CA offline?', answer: 'It only signs the issuing CA’s certificate, so keeping it powered off and off the network protects the key everything else trusts.' },
    { question: 'Should the root CA be joined to the domain?', answer: 'No. An offline root is a standalone CA; enterprise CAs must be domain-joined, so they’re used for the issuing tier.' },
    { question: 'What happens if the root CA’s CRL expires?', answer: 'Clients can’t complete revocation checks for certificates under it, and the issuing CA’s service may not start. Republish it before its Next Update date.' },
    { question: 'What does CAPolicy.inf do?', answer: 'It sets CA options at install and renewal, such as renewal key length, CRL periods and whether default templates load. It must be saved as ANSI with the .inf extension.' },
    { question: 'Why is the issuing CA’s certificate valid for fewer years than I asked for?', answer: 'The root CA decides. ValidityPeriodUnits and ValidityPeriod in the root’s registry (10 years in this guide) set how long the certificates it signs last, whatever the request asks for. To change it, run certutil -setreg CA\\ValidityPeriodUnits on the root and restart certsvc before you sign the issuing CA’s request or its renewal.' },
  ],
  status: 'published',
  reviewIntervalDays: 180,
  reviewNotes: 'Written 11 Dec 2026 from Microsoft’s two-tier PKI test lab guide (an archived 2012 R2 page, still Microsoft’s only end-to-end two-tier walkthrough), the current Install-AdcsCertificationAuthority reference and certutil/certreq. Deliberate changes from the lab: SHA256 and 4096-bit keys, no policy OID (Microsoft says use your own), HTTP rather than HTTPS for the web location, and -OutputCertRequestFile instead of the GUI. Chalks: worth a look given the lab is archived.',
}
