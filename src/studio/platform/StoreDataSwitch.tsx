'use client'

import { STORE_DATA_HELP, STORE_DATA_LABEL } from './storeData'

/** The "Store data in this browser" switch, with its one-line explanation (premium studios handoff §0.4). */
export default function StoreDataSwitch({ checked, onChange, id = 'store-data' }: { checked: boolean; onChange: (next: boolean) => void; id?: string }) {
  return (
    <div className="sd-store-data">
      <label htmlFor={id}>
        <input id={id} type="checkbox" role="switch" aria-checked={checked} aria-describedby={`${id}-help`} checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {' '}{STORE_DATA_LABEL}
      </label>
      <p id={`${id}-help`} className="muted small">{checked ? STORE_DATA_HELP.on : STORE_DATA_HELP.off}</p>
    </div>
  )
}
