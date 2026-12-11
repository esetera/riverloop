export const gatesPerLap = 4

export function splitTime(seconds: number) {
  const tenths = Math.round(seconds * 10)
  return Math.floor(tenths / 600) + ':' + (tenths / 10 % 60).toFixed(1).padStart(4, '0')
}

export class GateTimes {
  readonly laps: number[][] = []
  private previous = 0
  notice = ''
  until = 0

  cross(time: number) {
    let row = this.laps.at(-1)
    if (!row || row.length === gatesPerLap) {
      row = []
      this.laps.push(row)
    }
    const duration = time - this.previous
    this.previous = time
    const last = this.laps.at(-2)?.[row.length]
    row.push(duration)
    const change = last === undefined ? 0 : Math.round((duration - last) * 10)
    const comparison = last === undefined ? '' : change === 0 ? ' · Even' :
      ' · ' + (Math.abs(change) / 10).toFixed(1) + 's ' + (change < 0 ? 'faster' : 'slower')
    this.notice = 'Sector ' + row.length + ' · ' + splitTime(duration) + comparison
    this.until = time + 6
  }
}

export function renderSplits(panel: HTMLDetailsElement, times: GateTimes) {
  panel.open = false
  panel.hidden = !times.laps.length
  panel.replaceChildren()
  if (panel.hidden) return
  const summary = document.createElement('summary')
  const table = document.createElement('table')
  const head = table.createTHead().insertRow()
  for (const label of ['Lap', 'S1', 'S2', 'S3', 'S4', 'Total']) {
    const th = document.createElement('th')
    th.textContent = label
    head.append(th)
  }
  const body = table.createTBody()
  const best = Array.from({ length: gatesPerLap + 1 }, () => Infinity)
  const rows = times.laps.map(sectors => {
    const values = [...sectors]
    if (values.length === gatesPerLap) values.push(values.reduce((a, b) => a + b))
    values.forEach((v, i) => best[i] = Math.min(best[i], Math.round(v * 10)))
    return values
  })
  rows.forEach((values, lap) => {
    const row = body.insertRow()
    row.insertCell().textContent = String(lap + 1)
    best.forEach((fastest, i) => {
      const cell = row.insertCell()
      cell.textContent = values[i] === undefined ? '–' : splitTime(values[i])
      if (Math.round(values[i] * 10) === fastest) cell.className = 'fastest'
    })
  })
  summary.textContent = 'Sector times' + (Number.isFinite(best[gatesPerLap]) ?
    ' · Best lap ' + splitTime(best[gatesPerLap] / 10) : '')
  panel.append(summary, table)
}
