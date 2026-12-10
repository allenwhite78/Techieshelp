/** The execution trust badge shown on every tool (APP_PRINCIPLES 1.3). Driven by the CMS "Processing" field. */
export default function TrustBadge({ processing }: { processing?: string | null }) {
  if (processing === 'local-ai') {
    return (
      <span className="trust">
        <span aria-hidden="true">🔒</span> Runs on your device. The model downloads once; your data never leaves.
      </span>
    )
  }
  if (processing === 'ai') {
    return (
      <span className="trust server">
        <span aria-hidden="true">☁</span> Core tool runs in your browser. The optional AI feature sends only what it shows you.
      </span>
    )
  }
  if (processing === 'lookup') {
    return (
      <span className="trust">
        <span aria-hidden="true">🔎</span> Looks up public DNS and registry data from your browser. Nothing goes to our server.
      </span>
    )
  }
  if (processing === 'echo') {
    return (
      <span className="trust">
        <span aria-hidden="true">🔒</span> Our server only reads your own IP address from this connection. Nothing is logged.
      </span>
    )
  }
  return (
    <span className="trust">
      <span aria-hidden="true">🔒</span> Runs in your browser. Your data never leaves this device.
    </span>
  )
}
