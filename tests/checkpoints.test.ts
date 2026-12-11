import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GateTimes, gatesPerLap, splitTime } from '../src/checkpoints.ts'
import { LapRecorder, lapSplits } from '../src/progress.ts'

test('gate times interpolate across frames and keep partial laps separate', () => {
  const times = new GateTimes()
  const recorder = new LapRecorder(120)
  const cross = (split: number, time: number) => {
    if (split % (lapSplits / gatesPerLap) === 0) times.cross(time)
  }
  recorder.update(14, 28, cross)
  assert.equal(times.laps.length, 0)
  recorder.update(16, 32, cross)
  assert.deepEqual(times.laps, [[15]])
  recorder.update(60, 120, cross)
  recorder.update(70, 120, cross)
  recorder.update(85, 150, cross)
  assert.deepEqual(times.laps, [[15, 15, 15, 15], [25]])
  assert.match(times.notice, /10.0s slower/)
  recorder.update(95, 180, cross)
  assert.match(times.notice, /5.0s faster/)
  assert.equal(splitTime(59.98), '1:00.0')
})
