import { host } from '../src/host.js'
import { Group } from 'three'
import assert from 'node:assert/strict'

for (const hz of [20, 30, 60, 120]) {
  const scene = new Group(),
    chair = new Group(),
    ball = new Group()
  let taps = 0
  const resident = host(
    scene,
    { chair, ball },
    {
      tap(dx, dz) {
        assert(Math.hypot(dx, dz) <= 0.85)
        taps++
        ball.position.x *= -0.7
      },
    },
  )
  const root = scene.children[0]
  for (const [x, z] of [
    [2.17, 1.43],
    [-1.5, 2],
    [2.5, -0.45],
    [0.1, 2.2],
  ]) {
    ball.position.set(x, 0.46, z)
    const before = taps
    resident.act('ball')
    let active = true
    for (let i = 0; i < hz * 14; i++) {
      if (i === hz * 2) resident.act('ball')
      const p = root.position.clone()
      active = resident.step(1 / hz)
      assert(root.position.distanceTo(p) < 3.5 / hz)
      if (chair.position.z >= 1.039)
        assert(
          Math.hypot(root.position.x - 0.02, root.position.z - 1.04) > 0.88,
        )
    }
    assert(!active, 'failed to return to desk')
    assert(taps > before, 'missed ball')
    assert.equal(chair.position.z, 0)
  }
}
console.log(
  'Chair clearance, ball contact and return passed at 20, 30, 60 and 120 Hz.',
)
