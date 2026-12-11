import * as T from 'three'
import type { LoopRoute } from './route.ts'
import { gatesPerLap } from './checkpoints.ts'

// A transparent cutout keeps the illuminated rim and lettering to one draw.
function arch(index: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 768
  const ctx = canvas.getContext('2d')!
  const color = index === gatesPerLap ? '#ffcc60' : '#58ffdf'
  ctx.beginPath()
  ctx.moveTo(160, 768)
  ctx.lineTo(160, 480)
  ctx.arc(512, 480, 352, Math.PI, Math.PI * 2)
  ctx.lineTo(864, 768)
  ctx.shadowColor = color
  ctx.shadowBlur = 34
  ctx.strokeStyle = '#122d39'
  ctx.lineWidth = 36
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 20
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.strokeStyle = '#fffce3'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.fillStyle = '#102835'
  ctx.beginPath()
  ctx.roundRect(397, 85, 230, 86, 40)
  ctx.fill()
  ctx.strokeStyle = color
  ctx.stroke()
  ctx.fillStyle = color
  ctx.font = 'bold 46px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(index === gatesPerLap ? 'LAP' : '0' + index + ' / 04', 512, 144)
  for (const x of [160, 864]) {
    for (let y = 510; y < 730; y += 55) {
      ctx.beginPath()
      ctx.moveTo(x - 26, y + 20)
      ctx.lineTo(x, y)
      ctx.lineTo(x + 26, y + 20)
      ctx.lineWidth = 12
      ctx.stroke()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
}

export function addGates(scene: T.Scene, route: LoopRoute, start: number) {
  const plane = new T.PlaneGeometry(8, 6)
  const gates = Array.from({ length: gatesPerLap }, (_, i) => {
    const at = (i + 1) * route.length / gatesPerLap
    const { point, tangent } = route.frameAt(start + at)
    const gate = new T.Mesh(plane, arch(i + 1))
    gate.position.copy(point)
    gate.position.y += 2.8
    gate.rotation.y = Math.atan2(-tangent.x, -tangent.z)
    gate.visible = false
    scene.add(gate)
    return { gate, at }
  })
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(.045),
    new T.MeshBasicMaterial({ color: 0xffdd81, toneMapped: false }), 40)
  sparks.frustumCulled = false
  scene.add(sparks)
  const matrix = new T.Matrix4()
  return (distance: number, enabled: boolean, time: number, animate: boolean) => {
    sparks.visible = false
    const progress = (distance - start) % route.length
    for (const { gate, at } of gates) {
      const ahead = (at - progress + route.length) % route.length
      gate.visible = enabled && ahead < Math.min(140, route.length / gatesPerLap)
      if (!gate.visible) continue
      gate.material.opacity = 1 - T.MathUtils.smoothstep(ahead, 75, 140)
      if (!animate || ahead > 55) continue
      sparks.visible = true
      sparks.position.copy(gate.position)
      sparks.rotation.copy(gate.rotation)
      for (let i = 0; i < sparks.count; i++) {
        const u = (time * .29 + i * .618) % 1
        const size = Math.sin(u * Math.PI)
        matrix.makeScale(size, size * 1.8, size)
        matrix.setPosition((i % 2 ? 1 : -1) * (2.45 + .36 * Math.sin(i + u * 6)), u * 3.8 - 2.7, .4 * Math.cos(i))
        sparks.setMatrixAt(i, matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    }
  }
}
