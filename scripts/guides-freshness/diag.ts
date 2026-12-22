import { classifyLink } from './checks'
import { politeFetcher } from './fetch'
const U = `https://documentation.espressif.com/esp32_datasheet_en.pdf
https://documentation.espressif.com/esp32-c3_datasheet_en.pdf
https://documentation.espressif.com/esp32-s3_datasheet_en.pdf
https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf
https://www.wi-fi.org/wi-fi-macphy
https://docs.silabs.com/bluetooth/9.0.1/bluetooth-fundamentals-connections/coded-phy
https://docs.silabs.com/bluetooth/latest/bluetooth-fundamentals-connections/coded-phy
https://www.batteryuniversity.com/article/bu-802b-what-does-elevated-self-discharge-do
https://www.home-assistant.io/docs/automation/building-blocks/
https://grafana.com/docs/grafana-cloud/platform/pricing-and-usage/logs/
https://docs.soda.io/soda-documentation/soda-v3/sodacl-reference/metrics-and-checks
https://data.energizer.com/pdfs/L91.pdf
https://data.energizer.com/pdfs/l91.pdf
https://data.energizer.com/PDFs/L91.pdf
https://data.energizer.com/PDFs/l91.pdf
https://data.energizer.com/pdfs/lithiuml91l92_appman.pdf
https://static.thesafetysupplycompany.co.uk/L91.pdf
https://www.duracell.com/wp-content/uploads/2021/06/CR2032CH_225mAh.pdf
https://www.duracell.com/wp-content/uploads/2021/06/CR2032CH_265mAh-CS.pdf
https://www.duracell.com/wp-content/uploads/2021/06/CR2032CH_245mAh-CS.pdf
https://www.duracell.com/wp-content/uploads/2016/04/LI2032US10141.pdf
https://www.duracell.com/wp-content/uploads/2022/11/CR2032L2r_CSRF_R2-A.pdf
https://www.mouser.com/datasheet/2/490/LI2032US10141-1863639.pdf
https://www.isaca.org/credentialing/cism
https://ftpdocs.broadcom.com/cadocs/0/VVF_SPD_June2026.pdf
https://ftpdocs.broadcom.com/cadocs/0/VCF_SPD_May2026.pdf
https://atonementlicensing.com/blog/vmware-vcf-pricing/`.split('\n')
async function main() {
  const { allowed, fetchPage } = politeFetcher('TechiesHelpFreshnessBot/1.0 (+https://techieshelp.com/guides; checks that guide sources still exist)')
  for (const u of U) {
    if (!(await allowed(u))) { console.log('LINK robots', u); continue }
    const p = await fetchPage(u); const r = classifyLink(p.hops)
    console.log('LINK', r.outcome, 'detail' in r ? r.detail ?? '' : '', u, p.hops.map((h) => h.status).join('>'))
  }
}
main()
