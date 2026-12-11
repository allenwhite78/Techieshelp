/**
 * One editor per project across browser tabs (decision-studio-landing.md §6). Projects live in this browser's
 * IndexedDB, so two tabs can open the same one; without a lock their autosaves would overwrite each other.
 *
 * Tabs talk over a BroadcastChannel (same browser, same site, nothing leaves the device):
 * - a tab that opens a project asks who's editing it; if another tab answers within a moment, it opens read-only;
 * - "Take over editing" claims the project, and the tab that had it becomes read-only;
 * - after each save the editing tab says so, and read-only tabs reload the project.
 * Different projects in different tabs never block each other. Without BroadcastChannel, every tab edits.
 */
export type LockMessage =
  | { t: 'who'; project: string; from: string }
  | { t: 'mine'; project: string; from: string }
  | { t: 'claim'; project: string; from: string }
  | { t: 'saved'; project: string; from: string }

export type ChannelLike = { postMessage: (m: LockMessage) => void; onmessage: ((e: { data: LockMessage }) => void) | null; close: () => void }

// A message channel between tabs, not storage: nothing is kept.
export const CHANNEL = 'techieshelp-studio-tabs'
/** How long a newly opened tab waits for "I'm editing that" before it edits. */
export const ASK_MS = 250

export type LockEvents = {
  /** This tab lost (or never had) the right to edit `project`. */
  onReadOnly: (project: string) => void
  /** Another tab saved `project`; reload it if you're showing it read-only. */
  onRemoteSave: (project: string) => void
}

export class TabLock {
  readonly id = Math.random().toString(36).slice(2, 10)
  private project = ''
  private editing = false
  private ch: ChannelLike | null

  constructor(private ev: LockEvents, make: () => ChannelLike | null = defaultChannel) {
    this.ch = make()
    if (this.ch) this.ch.onmessage = (e) => this.receive(e.data)
  }

  get isEditing() { return this.editing }

  /** Open `project`: resolves true if this tab may edit it, false if another tab already is. */
  open(project: string, wait = ASK_MS): Promise<boolean> {
    this.project = project
    this.editing = false
    if (!this.ch) { this.editing = true; return Promise.resolve(true) }
    return new Promise((resolve) => {
      let answered = false
      const prev = this.ev.onReadOnly
      this.ev.onReadOnly = (p) => { if (p === project) answered = true; prev(p) }
      this.send({ t: 'who', project, from: this.id })
      setTimeout(() => {
        this.ev.onReadOnly = prev
        if (this.project !== project) return resolve(false)
        this.editing = !answered
        resolve(this.editing)
      }, wait)
    })
  }

  /** Take over editing: the other tab becomes read-only. */
  claim() {
    if (!this.project) return
    this.editing = true
    this.send({ t: 'claim', project: this.project, from: this.id })
  }

  /** Tell read-only tabs to reload after a save. */
  saved() { if (this.editing && this.project) this.send({ t: 'saved', project: this.project, from: this.id }) }

  close() { this.ch?.close(); this.ch = null }

  private send(m: LockMessage) { try { this.ch?.postMessage(m) } catch { /* closed */ } }

  private receive(m: LockMessage) {
    if (!m || m.from === this.id || m.project !== this.project) return
    if (m.t === 'who' && this.editing) this.send({ t: 'mine', project: this.project, from: this.id })
    else if (m.t === 'mine') this.ev.onReadOnly(m.project)
    else if (m.t === 'claim') { this.editing = false; this.ev.onReadOnly(m.project) }
    else if (m.t === 'saved' && !this.editing) this.ev.onRemoteSave(m.project)
  }
}

function defaultChannel(): ChannelLike | null {
  if (typeof BroadcastChannel === 'undefined') return null
  const bc = new BroadcastChannel(CHANNEL)
  const wrap: ChannelLike = {
    postMessage: (m) => bc.postMessage(m),
    onmessage: null,
    close: () => bc.close(),
  }
  bc.onmessage = (e: MessageEvent<LockMessage>) => wrap.onmessage?.({ data: e.data })
  return wrap
}
