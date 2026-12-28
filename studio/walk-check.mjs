import assert from 'node:assert/strict'
import { Scene } from 'three'
import { createTown } from '../src/town.js'
import { walkingRoutes, playerRadius } from '../src/walk.js'

const { colliders } = createTown(new Scene())
const free = (x, z) =>
  x >= -32 &&
  x <= 11.4 &&
  z >= -30 &&
  z <= 30 &&
  !colliders.some(
    (c) =>
      Math.abs(x - c.x) < c.w * 0.5 + playerRadius &&
      Math.abs(z - c.z) < c.d * 0.5 + playerRadius,
  )
const route = walkingRoutes(free, colliders)
for (let i = 0; i < 150; i++) {
  let p = { x: -1.6, z: 10.7 }
  const goal = { x: -30 + ((i * 13) % 41), z: -29 + ((i * 19) % 59) }
  const path = route(p, goal)
  assert(path.length, 'No route to ' + JSON.stringify(goal))
  for (const q of path) {
    const steps = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.01)
    for (let j = 0; j < steps; j++) {
      assert(
        free(p.x + ((q.x - p.x) * j) / steps, p.z + ((q.z - p.z) * j) / steps),
        'Obstacle on route to ' + JSON.stringify(goal),
      )
    }
    p = q
  }
}
console.log('150 tap destinations passed collision checks.')
