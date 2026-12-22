import { classifyLink } from './checks'
import { politeFetcher } from './fetch'
const U = `https://www.novacell.com.tw/images/duracell-battery/DURACELL_DL2032.pdf
https://static.thesafetysupplycompany.co.uk/L91.pdf
https://github.com/sodadata/soda-core/tree/v3
https://docs.silabs.com/bluetooth/latest/bluetooth-fundamentals-connections/coded-phy
https://redresscompliance.com/broadcom-vmware-vcf-vs-vvf-licensing-comparison-2026.html
https://atonementlicensing.com/blog/vmware-vsphere-foundation-pricing/
https://documentation.espressif.com/esp32-c3_datasheet_en.pdf`.split('\n')
async function main() {
  const { allowed, fetchPage } = politeFetcher('TechiesHelpFreshnessBot/1.0 (+https://techieshelp.com/guides; checks that guide sources still exist)')
  for (const u of U) {
    if (!(await allowed(u))) { console.log('LINK robots', u); continue }
    const p = await fetchPage(u); const r = classifyLink(p.hops)
    console.log('LINK', r.outcome, 'detail' in r ? r.detail ?? '' : '', u, p.hops.map((h) => h.status).join('>'))
  }
}
main()
