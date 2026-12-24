import { audioAvailable } from './runtime.js'
// Small original melodies. Audio never starts before an explicit gesture.
export function sound() {
  let context,
    master,
    wind,
    enabled = false,
    noteIndex = 0,
    beat = 0,
    step = 0,
    water = 0
  const tunes = [
    [7, 9, 12, 14, 16, 0, 14, 12, 9, 0, 7, 4, 2, 4, 7, 0],
    [0, 4, 7, 9, 12, 14, 12, 9, 7, -1, 9, 7, 4, 2, 0, -1],
    [4, 2, 0, 7, 9, 12, 9, 7, 4, 2, 4, 7, 5, 4, 2, -1],
    [12, -1, 7, 9, 4, -1, 2, 4, 0, -1, 4, 7, 9, -1, 7, 4]
  ]
  const tone = (n, len, amp, type = 'sine', r = 1) => {
    if (!enabled || context?.state !== 'running') return
    const osc = context.createOscillator(),
      gain = context.createGain(),
      t = context.currentTime
    osc.type = type
    osc.frequency.value = 261.6256 * 2 ** (n / 12)
    osc.frequency.exponentialRampToValueAtTime(osc.frequency.value * r, t + len)
    gain.gain.setValueAtTime(0.00001, t)
    gain.gain.exponentialRampToValueAtTime(amp, t + 0.013)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + len)
    osc.connect(gain)
    gain.connect(master)
    osc.start(t)
    osc.stop(t + len + 0.01)
  }
  function unlock() {
    if (!enabled || !audioAvailable()) return
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return
      try {
        context = new Audio()
      } catch {
        return
      }
      master = context.createGain()
      master.connect(context.destination)
      master.gain.value = 0.32
      const noise = context.createBuffer(1, context.sampleRate * 3, context.sampleRate),
        data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      const source = context.createBufferSource(),
        filter = context.createBiquadFilter()
      source.buffer = noise
      source.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = 633
      wind = context.createGain()
      wind.gain.value = 0.036
      source.connect(filter)
      filter.connect(wind)
      wind.connect(master)
      source.start()
    }
    if (context.state === 'suspended' || context.state === 'interrupted') context.resume().catch(() => {})
  }
  addEventListener('pointerdown', unlock, { passive: true })
  addEventListener('keydown', unlock)
  return {
    suspend() {
      context?.suspend().catch(() => {})
    },
    resume() {
      if (enabled && context && !document.hidden) context.resume().catch(() => {})
    },
    enable(v, gesture = false) {
      enabled = v
      if (!v) context?.suspend().catch(() => {})
      else if (gesture) unlock()
    },
    tap() {
      tone(16, 0.134, 0.085, 'sine', 1.25)
    },
    chime(i) {
      tone([7, 12, 16][i], 0.792, 0.187)
      tone([19, 24, 28][i], 0.301, 0.042)
    },
    reward() {
      tone(12, 0.42, 0.132)
      tone(16, 0.45, 0.076)
      tone(19, 0.62, 0.082)
    },
    frame({ area, walking, player }, t, period) {
      if (!enabled || context?.state !== 'running') return
      if (t > beat) {
        const i = noteIndex++ % 16,
          n = tunes[period][i]
        if (n !== -1) tone(n, 1.407, 0.103)
        if (i % 4 === 0) tone([0, -3, -5, -7][i / 4] - 12, 2.35, 0.067, 'triangle')
        beat = t + [0.49, 0.415, 0.535, 0.696][period]
        wind.gain.setTargetAtTime(0.024 + 0.009 * Math.sin(t * 0.664), context.currentTime, 0.45)
      }
      if (walking && t > step) {
        step = t + 0.287
        tone(-10, 0.107, 0.132, 'triangle', 0.36)
      }
      if (
        t > water &&
        (area === 'beach' || area === 'woods' || (area === 'plaza' && Math.hypot(player.x, player.z) < 4))
      ) {
        water = t + 0.64 + Math.random() * 0.53
        tone(2 + Math.random() * 16, 0.155, 0.067, 'sine', 2.14)
      }
    }
  }
}
