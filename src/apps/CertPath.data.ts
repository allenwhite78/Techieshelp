/**
 * Certification catalogue for the path planner. Exam codes and renewal rules
 * checked December 2026 against vendor pages; fees are approximate US list
 * prices and vary by country. Study hours are typical ranges, not vendor figures.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const SOURCES: Source[] = [
  { label: 'Microsoft: exam retirements', url: 'https://learn.microsoft.com/en-us/credentials/support/retired-certification-exams' },
  { label: 'AWS: certification FAQs (prices)', url: 'https://aws.amazon.com/certification/faqs/' },
  { label: 'AWS: recertification', url: 'https://aws.amazon.com/certification/recertification/' },
  { label: 'CompTIA: exam vouchers', url: 'https://www.comptia.org/en-us/certifications/exam-vouchers/' },
  { label: 'ISC2: exam pricing', url: 'https://www.isc2.org/register-for-exam/isc2-exam-pricing' },
  { label: 'ISACA: CISM exam', url: 'https://www.isaca.org/credentialing/cism/cism-exam' },
  { label: 'Linux Foundation: certifications', url: 'https://training.linuxfoundation.org/certification-catalog/' },
  { label: 'HashiCorp: Terraform Associate', url: 'https://developer.hashicorp.com/certifications/terraform-associate' },
  { label: 'Google Cloud: Associate Cloud Engineer', url: 'https://cloud.google.com/learn/certification/cloud-engineer' },
  { label: 'Cisco: CCNA', url: 'https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html' },
  { label: 'PeopleCert: renewals', url: 'https://www.peoplecert.org/Certifications/keep-your-certification-current-peoplecertplus' },
]

export type Renewal = { years: number | null; how: string }
export type Cert = {
  id: string; vendor: string; code: string; name: string; level: 1 | 2 | 3 | 4
  hours: number; fee: number; renewal: Renewal; note?: string; needs?: string[]
  /** The last day the exam can be taken (YYYY-MM-DD). Kept in the list so people who hold it can still add it. */
  retires?: string
}

const MS_ROLE: Renewal = { years: 1, how: 'Free online renewal assessment on Microsoft Learn, in the 6 months before expiry' }
const MS_FUND: Renewal = { years: null, how: 'Doesn’t expire' }
const AWS: Renewal = { years: 3, how: 'Pass the current version, or a higher-level AWS exam that covers it' }
const COMPTIA = (ceu: number): Renewal => ({ years: 3, how: `${ceu} CEUs through CompTIA’s CE programme, or pass the latest version` })
const PEOPLECERT: Renewal = { years: 3, how: 'Log CPD points through PeopleCert Plus, or pass another certification in the same suite' }

export const CERTS: Cert[] = [
  // Microsoft
  { id: 'az900', vendor: 'Microsoft', code: 'AZ-900', name: 'Azure Fundamentals', level: 1, hours: 15, fee: 99, renewal: MS_FUND },
  { id: 'ai901', vendor: 'Microsoft', code: 'AI-901', name: 'Azure AI Fundamentals', level: 1, hours: 15, fee: 99, renewal: MS_FUND, note: 'Replaced AI-900 in mid-2026.' },
  { id: 'sc900', vendor: 'Microsoft', code: 'SC-900', name: 'Security, Compliance and Identity Fundamentals', level: 1, hours: 15, fee: 99, renewal: MS_FUND },
  { id: 'ab900', vendor: 'Microsoft', code: 'AB-900', name: 'Microsoft 365 Copilot and Agent Administration Fundamentals', level: 1, hours: 15, fee: 99, renewal: MS_FUND, note: 'Replaced MS-900 in 2026.' },
  { id: 'az104', vendor: 'Microsoft', code: 'AZ-104', name: 'Azure Administrator Associate', level: 2, hours: 80, fee: 165, renewal: MS_ROLE },
  { id: 'ab650', vendor: 'Microsoft', code: 'AB-650', name: 'Microsoft 365 AI Services Administrator Associate', level: 2, hours: 80, fee: 165, renewal: MS_ROLE, note: 'Replaced MS-102, which retired on 30 November 2026. It’s an associate certification; Microsoft 365 no longer has an expert one.' },
  { id: 'ms102', vendor: 'Microsoft', code: 'MS-102', name: 'Microsoft 365 Administrator Expert', level: 3, hours: 80, fee: 165, renewal: MS_ROLE, retires: '2026-11-30' },
  { id: 'md102', vendor: 'Microsoft', code: 'MD-102', name: 'Endpoint Administrator Associate', level: 2, hours: 60, fee: 165, renewal: MS_ROLE },
  { id: 'sc300', vendor: 'Microsoft', code: 'SC-300', name: 'Identity and Access Administrator Associate', level: 2, hours: 60, fee: 165, renewal: MS_ROLE },
  { id: 'sc200', vendor: 'Microsoft', code: 'SC-200', name: 'Security Operations Analyst Associate', level: 2, hours: 70, fee: 165, renewal: MS_ROLE },
  { id: 'sc500', vendor: 'Microsoft', code: 'SC-500', name: 'Cloud and AI Security Engineer Associate', level: 2, hours: 80, fee: 165, renewal: MS_ROLE, note: 'Replaced AZ-500 in 2026.' },
  { id: 'az802', vendor: 'Microsoft', code: 'AZ-802', name: 'Windows Server Administrator Associate', level: 2, hours: 80, fee: 165, renewal: MS_ROLE, note: 'Single exam replacing AZ-800 and AZ-801.' },
  { id: 'az700', vendor: 'Microsoft', code: 'AZ-700', name: 'Azure Network Engineer Associate', level: 2, hours: 70, fee: 165, renewal: MS_ROLE },
  { id: 'az305', vendor: 'Microsoft', code: 'AZ-305', name: 'Azure Solutions Architect Expert', level: 3, hours: 100, fee: 165, renewal: MS_ROLE, needs: ['az104'], note: 'Needs AZ-104 as well to be awarded.' },
  { id: 'az401', vendor: 'Microsoft', code: 'AZ-401', name: 'Agentic DevOps Engineer Expert', level: 3, hours: 90, fee: 165, renewal: MS_ROLE, needs: ['az104'], note: 'Replaces AZ-400 and was in beta when last checked. You also need AZ-104 or GH-300 (GitHub Copilot) to be awarded it.' },
  { id: 'az400', vendor: 'Microsoft', code: 'AZ-400', name: 'DevOps Engineer Expert', level: 3, hours: 90, fee: 165, renewal: MS_ROLE, needs: ['az104'], retires: '2027-02-01', note: 'Retires on 1 February 2027. Needs AZ-104 as well to be awarded.' },
  { id: 'ai103', vendor: 'Microsoft', code: 'AI-103', name: 'Azure AI Apps and Agents Developer Associate', level: 2, hours: 80, fee: 165, renewal: MS_ROLE, note: 'Replaced AI-102 in 2026.' },
  { id: 'dp900', vendor: 'Microsoft', code: 'DP-900', name: 'Azure Data Fundamentals', level: 1, hours: 15, fee: 99, renewal: MS_FUND },
  { id: 'dp700', vendor: 'Microsoft', code: 'DP-700', name: 'Fabric Data Engineer Associate', level: 2, hours: 80, fee: 165, renewal: MS_ROLE },
  // AWS
  { id: 'clf', vendor: 'AWS', code: 'CLF-C02', name: 'Cloud Practitioner', level: 1, hours: 20, fee: 100, renewal: AWS },
  { id: 'aif', vendor: 'AWS', code: 'AIF-C01', name: 'AI Practitioner', level: 1, hours: 20, fee: 100, renewal: AWS },
  { id: 'saa', vendor: 'AWS', code: 'SAA-C03', name: 'Solutions Architect Associate', level: 2, hours: 90, fee: 150, renewal: AWS },
  { id: 'soa', vendor: 'AWS', code: 'SOA-C03', name: 'CloudOps Engineer Associate', level: 2, hours: 90, fee: 150, renewal: AWS, note: 'Formerly SysOps Administrator.' },
  { id: 'dva', vendor: 'AWS', code: 'DVA-C03', name: 'Developer Associate', level: 2, hours: 80, fee: 150, renewal: AWS, note: 'C03 version from 1 December 2026.' },
  { id: 'dea', vendor: 'AWS', code: 'DEA-C01', name: 'Data Engineer Associate', level: 2, hours: 80, fee: 150, renewal: AWS },
  { id: 'sap', vendor: 'AWS', code: 'SAP-C03', name: 'Solutions Architect Professional', level: 3, hours: 150, fee: 300, renewal: AWS, note: 'C03 version from 17 November 2026.' },
  { id: 'dop', vendor: 'AWS', code: 'DOP-C02', name: 'DevOps Engineer Professional', level: 3, hours: 150, fee: 300, renewal: AWS },
  { id: 'aip', vendor: 'AWS', code: 'AIP-C01', name: 'Generative AI Developer Professional', level: 3, hours: 140, fee: 300, renewal: AWS },
  { id: 'scs', vendor: 'AWS', code: 'SCS-C03', name: 'Security Specialty', level: 3, hours: 120, fee: 300, renewal: AWS },
  // CompTIA
  { id: 'aplus', vendor: 'CompTIA', code: 'A+ (220-1201/1202)', name: 'A+', level: 1, hours: 120, fee: 548, renewal: COMPTIA(20), note: 'Two exams; the fee covers both.' },
  { id: 'netplus', vendor: 'CompTIA', code: 'N10-009', name: 'Network+', level: 2, hours: 80, fee: 399, renewal: COMPTIA(30) },
  { id: 'secplus', vendor: 'CompTIA', code: 'SY0-801', name: 'Security+', level: 2, hours: 90, fee: 439, renewal: COMPTIA(50), note: 'New version from 17 November 2026. The older SY0-701 can be taken in English until 11 June 2027.' },
  { id: 'cysa', vendor: 'CompTIA', code: 'CS0-004', name: 'CySA+', level: 3, hours: 100, fee: 439, renewal: COMPTIA(60), note: 'CS0-003 retired in English on 22 December 2026.' },
  { id: 'linuxplus', vendor: 'CompTIA', code: 'XK0-006', name: 'Linux+', level: 2, hours: 90, fee: 399, renewal: COMPTIA(50) },
  // Security bodies
  { id: 'isc2cc', vendor: 'ISC2', code: 'CC', name: 'Certified in Cybersecurity', level: 1, hours: 30, fee: 199, renewal: { years: 3, how: '45 CPE credits over three years plus an annual fee' } },
  { id: 'cissp', vendor: 'ISC2', code: 'CISSP', name: 'Certified Information Systems Security Professional', level: 4, hours: 200, fee: 749, renewal: { years: 3, how: '120 CPE credits over three years plus an annual fee' }, note: 'Needs five years’ paid security experience (four with a degree or approved certification); otherwise you become an Associate of ISC2.' },
  { id: 'cism', vendor: 'ISACA', code: 'CISM', name: 'Certified Information Security Manager', level: 4, hours: 150, fee: 760, renewal: { years: 3, how: '120 CPE hours over three years (at least 20 a year) plus an annual fee' }, note: 'Needs five years’ experience, three in security management.' },
  // Cloud native and platform
  { id: 'cka', vendor: 'Linux Foundation', code: 'CKA', name: 'Certified Kubernetes Administrator', level: 3, hours: 100, fee: 445, renewal: { years: 2, how: 'Pass the current exam again' }, note: 'Hands-on exam in a live cluster.' },
  { id: 'ckad', vendor: 'Linux Foundation', code: 'CKAD', name: 'Certified Kubernetes Application Developer', level: 3, hours: 80, fee: 445, renewal: { years: 2, how: 'Pass the current exam again' } },
  { id: 'cks', vendor: 'Linux Foundation', code: 'CKS', name: 'Certified Kubernetes Security Specialist', level: 4, hours: 100, fee: 445, renewal: { years: 2, how: 'Pass the current exam again' }, needs: ['cka'], note: 'Needs an active CKA.' },
  { id: 'tf', vendor: 'HashiCorp', code: 'Terraform Associate', name: 'Terraform Associate', level: 2, hours: 30, fee: 71, renewal: { years: 2, how: 'Pass the current version again' }, note: 'The current version is 004, tested on Terraform 1.12.' },
  { id: 'gcace', vendor: 'Google Cloud', code: 'ACE', name: 'Associate Cloud Engineer', level: 2, hours: 80, fee: 125, renewal: { years: 3, how: 'Pass the standard exam for three more years, or complete Google’s set courses or skill badges for one' } },
  // Networking
  { id: 'ccna', vendor: 'Cisco', code: '200-301', name: 'CCNA', level: 2, hours: 150, fee: 300, renewal: { years: 3, how: '30 Continuing Education credits, or pass a qualifying exam' }, note: 'Version 1.1 ends on 2 February 2027 and version 2.0 starts the next day, so study for the one you’ll sit.' },
  // Service and project management
  { id: 'itil', vendor: 'PeopleCert', code: 'ITIL Foundation', name: 'ITIL Foundation (Version 5)', level: 1, hours: 20, fee: 450, renewal: PEOPLECERT },
  { id: 'prince2', vendor: 'PeopleCert', code: 'PRINCE2 7 Foundation', name: 'PRINCE2 Foundation', level: 1, hours: 25, fee: 450, renewal: PEOPLECERT },
]
export const BY_ID = Object.fromEntries(CERTS.map((c) => [c.id, c])) as Record<string, Cert>

export type Role = { id: string; name: string; path: string[]; why: string }
export const ROLES: Role[] = [
  { id: 'desk', name: 'Service desk and desktop support', path: ['aplus', 'itil', 'md102', 'ab900', 'netplus', 'secplus'], why: 'A+ proves the basics; ITIL explains how support works; MD-102 covers Intune and Windows management.' },
  { id: 'm365', name: 'Microsoft 365 administrator', path: ['ab900', 'sc900', 'md102', 'sc300', 'ab650'], why: 'Identity is the core of Microsoft 365; AB-650 then covers running the tenant and its AI services.' },
  { id: 'azadmin', name: 'Azure administrator', path: ['az900', 'az104', 'az700', 'tf', 'az305'], why: 'AZ-104 is the core; networking and Terraform make you useful on real projects; AZ-305 for architecture.' },
  { id: 'awsops', name: 'AWS cloud engineer', path: ['clf', 'saa', 'soa', 'tf', 'sap'], why: 'Solutions Architect Associate first for breadth, then CloudOps for operations depth.' },
  { id: 'architect', name: 'Cloud solutions architect', path: ['az900', 'az104', 'az305', 'saa', 'sap', 'tf'], why: 'Expert-level Azure and AWS architecture, with infrastructure as code.' },
  { id: 'secanalyst', name: 'Security analyst (SOC)', path: ['secplus', 'sc900', 'sc200', 'cysa', 'cissp'], why: 'Security+ is the common baseline; SC-200 and CySA+ cover detection and response; CISSP later with experience.' },
  { id: 'seceng', name: 'Cloud security engineer', path: ['secplus', 'sc300', 'sc500', 'scs', 'cks', 'cissp'], why: 'Identity first, then cloud security on Azure and AWS, Kubernetes security, and CISSP once experience allows.' },
  { id: 'network', name: 'Network engineer', path: ['netplus', 'ccna', 'az700', 'secplus'], why: 'Network+ and CCNA for fundamentals and routing and switching, then cloud networking.' },
  { id: 'platform', name: 'DevOps and platform engineer', path: ['linuxplus', 'tf', 'ckad', 'cka', 'az401', 'dop'], why: 'Linux, infrastructure as code and Kubernetes are the core skills; then a DevOps expert certification.' },
  { id: 'data', name: 'Data engineer', path: ['dp900', 'dp700', 'dea', 'tf'], why: 'Fabric and AWS data engineering cover most UK data platform roles.' },
  { id: 'ai', name: 'AI engineer', path: ['ai901', 'aif', 'ai103', 'aip'], why: 'Fundamentals for both clouds, then building AI apps and agents on Azure and AWS.' },
  { id: 'manager', name: 'IT manager or service owner', path: ['itil', 'prince2', 'az900', 'sc900', 'cism'], why: 'Service and project management first, cloud and security literacy, then CISM if you manage security.' },
]
