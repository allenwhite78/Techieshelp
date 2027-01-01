/**
 * The standards and versions each tool implements or was checked against, for the "About this tool" panel. Keyed like
 * TOOL_SOURCES (the component key), plus the studios. List only what the code really does; a tool that isn't here has no
 * "Standards and versions" row. Add a STANDARDS export beside the tool's SOURCES, then a line here.
 */
import { STANDARDS as Cvss } from './Cvss.logic'
import { STANDARDS as DataContract } from './DataContract.logic'
import { STANDARDS as DataProduct } from './DataProduct.logic'
import { STANDARDS as EmailAuth } from './EmailAuth.logic'
import { STANDARDS as UuidUlid } from './UuidUlid.logic'
import { STANDARDS as Dscp } from './Dscp.logic'
import { STANDARDS as Ipv6 } from './Ipv6.logic'
import { STANDARDS as PasswordPolicy } from './PasswordPolicy.logic'
import { STANDARDS as HttpReference } from './HttpReference.data'
import { STANDARDS as Jwt } from './Jwt.logic'
import { STANDARDS as Ldap } from './Ldap.logic'
import { STANDARDS as Semver } from './Semver.logic'
import { STANDARDS as CidrPlanner } from './CidrPlanner.logic'
import { STANDARDS as RouteSummary } from './RouteSummary.logic'
import { STANDARDS as CronGenerator } from './CronGenerator.logic'
import { STANDARDS as Hash } from './Hash.logic'
import { STANDARDS as Chmod } from './Chmod.logic'
import { STANDARDS as MtuMss } from './MtuMss.logic'
import { STANDARDS as DataSize } from './DataSize.logic'
import { STANDARDS as Timestamp } from './Timestamp.logic'
import { STANDARDS as Logrotate } from './Logrotate.logic'
import { STANDARDS as Fstab } from './Fstab.logic'
import { STANDARDS as SshConfig } from './SshConfig.logic'
import { STANDARDS as TlsConfig } from './TlsConfig.logic'
import { STANDARDS as SecurityHeaders } from './SecurityHeaders.logic'
import { STANDARDS as Dockerfile } from './Dockerfile.logic'
import { STANDARDS as DockerCompose } from './DockerCompose.logic'
import { STANDARDS as K8sYaml } from './K8sYaml.logic'
import { STANDARDS as Sudoers } from './Sudoers.logic'
import { STANDARDS as Systemd } from './Systemd.logic'
import { STANDARDS as ReverseDns } from './ReverseDns.logic'
import { STANDARDS as LinuxAcl } from './LinuxAcl.logic'

export const TOOL_STANDARDS: Record<string, string[]> = {
  'cvss-calculator': Cvss,
  'data-contract-generator': DataContract,
  'data-product-canvas': DataProduct,
  'email-auth-records': EmailAuth,
  'uuid-ulid-tool': UuidUlid,
  'dscp-qos-reference': Dscp,
  'ipv6-planner': Ipv6,
  'password-policy-checker': PasswordPolicy,
  'http-reference': HttpReference,
  'jwt-decoder': Jwt,
  'ldap-filter-builder': Ldap,
  'semver-range-tester': Semver,
  'cidr-planner': CidrPlanner,
  'route-summarisation-calculator': RouteSummary,
  'cron-generator': CronGenerator,
  'hash-suite': Hash,
  'chmod-calculator': Chmod,
  'mtu-mss-calculator': MtuMss,
  'data-size-converter': DataSize,
  'timestamp-converter': Timestamp,
  'logrotate-generator': Logrotate,
  'fstab-mount-builder': Fstab,
  'ssh-config-builder': SshConfig,
  'tls-config-generator': TlsConfig,
  'security-headers': SecurityHeaders,
  'dockerfile-generator': Dockerfile,
  'docker-compose-builder': DockerCompose,
  'kubernetes-yaml-generator': K8sYaml,
  'sudoers-builder': Sudoers,
  'systemd-generator': Systemd,
  'reverse-dns-checker': ReverseDns,
  'linux-acl-builder': LinuxAcl,
  'studio:diagram': ['ArchiMate 3.2', 'ArchiMate 4', 'C4 model'],
  'studio:cloud-costs': ['FOCUS 1.0–1.5', 'AWS CUR 2.0'],
}
