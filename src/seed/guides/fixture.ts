/**
 * Publishes the engine fixture guide (src/guides/fixtures.ts) so a guide page exists to test against: local
 * development and the SEO guard in CI. Never run this on the live site.
 *
 *   npm run seed:guide-fixture
 */
import { getPayload } from 'payload'
import config from '@payload-config'
import { FIXTURE_GUIDE } from '../../guides/fixtures'

if (process.env.NODE_ENV === 'production' && !process.env.CI) {
  console.error('Refusing to publish the fixture guide outside development or CI.')
  process.exit(1)
}
const payload = await getPayload({ config })
const vendor = (await payload.find({ collection: 'vendors', where: { slug: { equals: 'azure' } }, limit: 1, depth: 0 })).docs[0]
const { freshness, createdAt: _c, updatedAt: _u, contentUpdatedAt: _cu, ...data } = FIXTURE_GUIDE
const doc = { ...data, sceneSlug: 'guide-engine-fixture', vendors: vendor ? [vendor.id] : [], product: 'Azure', startHere: true, freshness }
const found = (await payload.find({ collection: 'guides', where: { slug: { equals: FIXTURE_GUIDE.slug } }, limit: 1, depth: 0 })).docs[0]
if (found) await payload.update({ collection: 'guides', id: found.id, data: doc as never })
else await payload.create({ collection: 'guides', data: doc as never })
payload.logger.info(`[guides] fixture guide published at /guides/${FIXTURE_GUIDE.slug}`)
process.exit(0)
