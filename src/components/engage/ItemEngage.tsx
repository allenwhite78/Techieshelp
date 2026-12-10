import type { ItemType } from '@/lib/engage'
import RecordRecent from './RecordRecent'
import SaveButton from './SaveButton'

/** The ⭐ Save button plus "Recently used" recording, for an item page's header. */
export default function ItemEngage({ itemType, slug, title }: { itemType: ItemType; slug: string; title: string }) {
  return (
    <>
      <RecordRecent itemType={itemType} slug={slug} title={title} />
      <SaveButton itemType={itemType} slug={slug} title={title} />
    </>
  )
}
