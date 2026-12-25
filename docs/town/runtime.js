// Browser lifecycle and cross-tab result notifications.
export const frameInterval = paused => paused ? 80 : 0
export const audioAvailable = () => true
export const createWorldWhenReady = (createWorld, canvas, actions) => createWorld(canvas, actions)
export const onFailure = (ctx, error, fail) => fail(error)

export function bindRuntime(ctx, updateClock) {
  const resume = () => {
    ctx.sound.resume()
    updateClock()
    ctx.sync()
    ctx.world.resize()
  }
  addEventListener('pageshow', e => {
    if (e.persisted) resume()
  })
  addEventListener('storage', e => {
    if (e.key?.startsWith('mobby.town.arrival.') && e.newValue) ctx.sync()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ctx.sound.suspend()
    else resume()
  })
}
export async function studioRequest(data, signal) {
  const response = await fetch('/api/town-studio', {
    method: 'POST', redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal
  })
  const value = await response.json()
  if (!response.ok || !value || value.error) throw Object.assign(Error('studio'), { reason: value?.error })
  return value
}
