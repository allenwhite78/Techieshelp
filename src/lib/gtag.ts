/**
 * Server-rendered Google tag (gtag.js) for every page, with Google Consent Mode v2 defaults.
 * Loading the tag in the HTML lets Google detect it and send cookieless pings before consent;
 * no analytics or ad cookies are set until the visitor allows them (see components/Analytics.tsx).
 */

export const GA4_ID_RE = /^G-[A-Z0-9]{4,20}$/

export function validGa4Id(id?: string | null): string | null {
  const v = (id ?? '').trim().toUpperCase()
  return GA4_ID_RE.test(v) ? v : null
}

export function gtagInlineScript(id: string, consentMode: 'builtin' | 'google-cmp' | 'none' | null | undefined): string {
  const granted = consentMode === 'none'
  const state = granted ? 'granted' : 'denied'
  // The ID is validated against GA4_ID_RE, so it is safe to embed.
  return [
    'window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}',
    'window.__thGaInline=true;',
    `gtag('consent','default',{analytics_storage:'${state}',ad_storage:'${state}',ad_user_data:'${state}',ad_personalization:'${state}',wait_for_update:500});`,
    // re-apply a returning visitor's saved choice before the first hit
    consentMode === 'builtin' || !consentMode
      ? "try{var c=JSON.parse(localStorage.getItem('th-consent-v1')||'null');if(c){var a=c.analytics?'granted':'denied',d=c.ads?'granted':'denied';gtag('consent','update',{analytics_storage:a,ad_storage:d,ad_user_data:d,ad_personalization:d});}}catch(e){}"
      : '',
    "gtag('js',new Date());",
    // Tool pages: report the path only, never a query string or fragment that could hold inputs (principle 1.4).
    `gtag('config','${id}',Object.assign({anonymize_ip:true},/^\\/apps\\//.test(location.pathname)?{page_location:location.origin+location.pathname}:{}));`,
  ].join('')
}
