/// <reference lib="webworker" />
import { route, type RouteIn } from './Archi.route'

// Routes lines off the main thread so big landscapes don't freeze the page.
self.onmessage = (e: MessageEvent<{ job: number; input: RouteIn }>) => {
  const { job, input } = e.data
  let last = 0
  const routes = route(input, (done, total) => {
    const now = Date.now()
    if (now - last > 120 || done === total) { last = now; (self as unknown as Worker).postMessage({ job, progress: [done, total] }) }
  })
  ;(self as unknown as Worker).postMessage({ job, routes })
}
