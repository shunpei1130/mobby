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
