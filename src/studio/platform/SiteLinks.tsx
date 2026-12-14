import Link from '@/components/Link'

/**
 * The way out of every studio, at the left of its top bar: the logo and a visible "Techies Help" link to the home
 * page, plus "All Studios". (The logo alone, with only a hover title, was hard to find, and phones show no titles.)
 */
export default function SiteLinks() {
  return (
    <nav className="sd-site" aria-label="Techies Help">
      <Link href="/" className="sd-home">
        <span className="sd-logo" aria-hidden="true">th</span>
        <span className="sd-home-text">Techies Help</span>
        <span className="sd-home-short">Home</span>
      </Link>
      <Link href="/studios" className="sd-site-link">All Studios</Link>
      <span className="sd-site-sep" aria-hidden="true" />
    </nav>
  )
}
