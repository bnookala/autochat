import fs from 'node:fs'
import path from 'node:path'
import { home, ensureDir } from './paths.js'
import { DEFAULT_ROOM, parseRoom } from './protocol.js'

// Keys from older versions (launch, tmuxSplit, idleMs, countdownSeconds, focus) are ignored, except
// that `launch: "off"`, which the app's Pause wrote, reads as `lounge: "off"` (#118): whoever
// paused autochat stays out of the lounge.
export const DEFAULTS = {
  room: DEFAULT_ROOM,
  // on | off: in the lounge's room while autochat runs
  lounge: 'on',
  announce: true,
  // set by agents.ack: the human saw "Agents read your messages as input…"
  agentsInterventionAck: false,
  // on | off: after their tool calls, tell agents in the agent room what's waiting for them
  doorbell: 'on'
}

export const LOUNGE_MODES = ['on', 'off']
// Settings `autochat config` no longer takes: always on (#118) has nothing left for them to do.
export const REMOVED_KEYS = ['launch', 'tmuxSplit', 'idleMs', 'countdownSeconds', 'focus']
export const DOORBELL_MODES = ['on', 'off']

export const configPath = () => path.join(home(), 'config.json')

export function loadConfig () {
  let cfg = {}
  try { cfg = JSON.parse(fs.readFileSync(configPath(), 'utf8')) } catch {}
  const merged = { ...DEFAULTS, ...cfg }
  if (cfg?.launch === 'off' && cfg.lounge === undefined) merged.lounge = 'off'
  try { parseRoom(merged.room) } catch { merged.room = DEFAULT_ROOM }
  return merged
}

export function saveConfig (patch) {
  const next = { ...loadConfig(), ...patch }
  ensureDir(home())
  const tmp = configPath() + '.' + process.pid + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', { mode: 0o600 })
  fs.renameSync(tmp, configPath())
  return next
}
