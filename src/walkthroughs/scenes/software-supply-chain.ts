import type { Scene } from '../types'

/**
 * No. 129 (handoff part 2 §3.8): software supply chain security. Reviewed source, a build in CI, an SBOM (SPDX or
 * CycloneDX), SLSA provenance, keyless signing with Sigstore (Fulcio certificate from the CI's OIDC identity, Rekor
 * transparency log), verification at deploy time, and using SBOMs when a new vulnerability lands. Names are
 * fictional.
 */
const B = { w: 190, h: 90 }
export const softwareSupplyChain: Scene = {
  slug: 'software-supply-chain',
  title: 'Software supply chain: SBOM, signing, provenance',
  summary: 'How to prove what is running is what you built: a reviewed commit, a CI build that produces an SBOM and provenance, keyless signing with Sigstore, a deploy-time check that refuses anything unsigned, and finding affected images fast.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'src', kind: 'archimate:artifact', label: 'Commit', sublabel: 'reviewed pull request', x: 20, y: 250, ...B },
    { id: 'ci', kind: 'archimate:application-process', label: 'CI build', sublabel: 'clean runner', x: 270, y: 250, ...B },
    { id: 'img', kind: 'archimate:artifact', label: 'Container image', sublabel: 'orders:1.8.2', x: 520, y: 250, ...B, hidden: true },
    { id: 'sbom', kind: 'archimate:artifact', label: 'SBOM', sublabel: 'SPDX or CycloneDX', x: 520, y: 60, ...B, hidden: true },
    { id: 'prov', kind: 'archimate:artifact', label: 'Provenance (SLSA)', sublabel: 'who, what, how it was built', x: 520, y: 440, ...B, hidden: true },
    { id: 'sig', kind: 'archimate:application-component', label: 'Sigstore', sublabel: 'short-lived cert + transparency log', x: 770, y: 60, w: 200, h: 90, hidden: true },
    { id: 'reg', kind: 'archimate:system-software', label: 'Registry', sublabel: 'image, signature, attestations', x: 770, y: 250, w: 200, h: 90, hidden: true },
    { id: 'k8s', kind: 'archimate:node', label: 'Cluster admission check', sublabel: 'verify before running', x: 1000, y: 250, w: 180, h: 90, hidden: true },
  ],
  edges: [
    { id: 's-c', from: 'src', to: 'ci', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'c-i', from: 'ci', to: 'img', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'c-s', from: 'ci', to: 'sbom', kind: 'archimate:flow', fromSide: 'top', toSide: 'left', hidden: true },
    { id: 'c-p', from: 'ci', to: 'prov', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
    { id: 's-sig', from: 'sbom', to: 'sig', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'sign', hidden: true },
    { id: 'i-r', from: 'img', to: 'reg', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'sig-r', from: 'sig', to: 'reg', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'r-k', from: 'reg', to: 'k8s', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'risk', title: 'Attacks on the pipeline',
      caption: 'Supply chain attacks tamper with code, dependencies or the build, so a trusted release carries something malicious. The defence is being able to prove where every artifact came from.',
      actions: [{ do: 'highlight', target: 'ci', colour: 'amber' }],
    },
    {
      id: 'build', title: 'Build from reviewed source in CI',
      caption: 'Only reviewed, merged commits are built, and only by CI on a clean, short-lived runner, never on a developer’s laptop. The build’s steps are defined in the repository.',
      actions: [{ do: 'packet', edge: 's-c', label: 'merged commit' }, { do: 'show', target: ['img', 'c-i'], at: 800 }, { do: 'packet', edge: 'c-i', label: 'image', at: 1000 }],
    },
    {
      id: 'sbom', title: 'An SBOM lists what’s inside',
      caption: 'The build generates a software bill of materials, in SPDX or CycloneDX format, listing every package and version in the image, including dependencies of dependencies.',
      actions: [{ do: 'show', target: ['sbom', 'c-s'] }, { do: 'packet', edge: 'c-s', label: 'SBOM', at: 300 }],
    },
    {
      id: 'prov', title: 'Provenance records how it was built',
      caption: 'A provenance attestation, following SLSA, records which source commit, which build system and which steps produced the image. Higher SLSA levels make it hard to forge, even for the people who wrote the build.',
      actions: [{ do: 'show', target: ['prov', 'c-p'] }, { do: 'packet', edge: 'c-p', label: 'provenance', at: 300 }],
    },
    {
      id: 'sign', title: 'Sign without long-lived keys',
      caption: 'Sigstore signs keylessly: the CI job’s OIDC identity gets a short-lived certificate from Fulcio, signs the image and attestations, and the signature is recorded in the public Rekor transparency log.',
      actions: [{ do: 'show', target: ['sig', 's-sig'] }, { do: 'packet', edge: 's-sig', label: 'sign', colour: 'violet', at: 300 }, { do: 'badge', target: 'sig', text: 'Logged in Rekor', tone: 'ok', at: 1100 }],
    },
    {
      id: 'publish', title: 'Publish together',
      caption: 'The image, its signature, the SBOM and the provenance are stored in the registry together, so anyone pulling the image can check all of them.',
      actions: [{ do: 'show', target: ['reg', 'i-r', 'sig-r'] }, { do: 'packet', edge: 'i-r', label: 'push', at: 300 }, { do: 'packet', edge: 'sig-r', label: 'signature', at: 300 }],
    },
    {
      id: 'verify', title: 'Verify before it runs',
      caption: 'An admission policy in the cluster checks that the signature came from Contoso’s CI identity and that the provenance names the right repository. An image built anywhere else is refused.',
      actions: [{ do: 'show', target: ['k8s', 'r-k'] }, { do: 'packet', edge: 'r-k', label: 'deploy', at: 300 }, { do: 'badge', target: 'k8s', text: 'Verified', tone: 'ok', at: 1000 }],
    },
    {
      id: 'cve', title: 'When a new vulnerability lands',
      caption: 'When a serious flaw is announced in a popular library, searching the stored SBOMs shows in minutes which images contain the affected version, instead of days of guessing.',
      actions: [{ do: 'highlight', target: 'sbom', colour: 'cyan', pulse: true }, { do: 'badge', target: 'sbom', text: '3 images affected', tone: 'warn', at: 700 }],
    },
  ],
  transcript: 'Software supply chain security using SBOMs (SPDX and CycloneDX), SLSA build provenance, and Sigstore keyless signing (Fulcio certificates issued against an OIDC identity and the Rekor transparency log), with deploy-time verification by an admission policy, as described by the SLSA, Sigstore, SPDX and CycloneDX projects and CISA’s SBOM guidance. Explained in our own words; names are fictional.',
  related: { tools: ['cicd-pipeline-generator', 'dockerfile-generator', 'secrets-scanner'], articles: ['dockerfile-best-practices'], walkthroughs: ['cicd-pipeline-stages', 'vulnerability-management-lifecycle', 'container-build-deploy'] },
}
