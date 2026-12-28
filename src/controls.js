import { reduced } from './motion.js'
import * as T from 'three'
import { walkingRoutes } from './walk.js'

export function movementControls({
  el,
  canvas,
  camera,
  pos,
  free,
  colliders,
  scene,
  stops,
  go,
  active,
  zoom,
  swimming,
  riding,
}) {
  const pad = el.querySelector('#stick'),
    thumb = pad.firstElementChild
  const routeTo = walkingRoutes(free, colliders)
  const ray = new T.Raycaster(),
    floor = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const marker = new T.Mesh(
    new T.RingGeometry(0.34, 0.46, 32).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xff5930,
      depthWrite: false,
      depthTest: false,
    }),
  )
  marker.renderOrder = 10
  scene.add(marker)
  let route = [],
    drag,
    pinch,
    pace = 0
  marker.visible = false

  function cancelPath() {
    route = []
    pace = 0
    marker.visible = false
  }
  function release() {
    drag = pinch = null
    pad.classList.remove('held')
    thumb.style.transform = ''
  }
  function reset() {
    cancelPath()
    release()
  }
  function tap(x, y) {
    const bounds = canvas.getBoundingClientRect()
    ray.setFromCamera(
      {
        x: (2 * (x - bounds.left)) / bounds.width - 1,
        y: 1 - (2 * (y - bounds.top)) / bounds.height,
      },
      camera,
    )
    const target = ray.ray.intersectPlane(floor, new T.Vector3())
    if (!target) return
    if (swimming()) {
      target.x = T.MathUtils.clamp(target.x, 13.45, 27.05)
      target.z = T.MathUtils.clamp(target.z, -20, 20)
      route = [target]
    } else {
      const hit = ray.intersectObjects(scene.children)[0]?.point
      if (hit) {
        const picked = stops.find(
          ([id, , px, pz]) =>
            Math.hypot(px - hit.x, pz - hit.z) < (id === 'studio' ? 2.7 : 1.8),
        )
        if (picked) {
          go(picked, true)
          return
        }
      }
      if (riding()) return
      target.x = T.MathUtils.clamp(target.x, -32, 11.4)
      target.z = T.MathUtils.clamp(target.z, -30, 30)
      route = routeTo(pos, target)
    }
    const last = route.at(-1)
    if (last) {
      marker.position.set(last.x, 0.09, last.z)
      marker.visible = true
    }
  }

  function steer(x, y) {
    const dx = x - drag.x,
      dy = y - drag.y
    const length = Math.hypot(dx, dy)
    if (length > 7) drag.moved = true
    const scale =
      Math.min(1, Math.max(0, (length - 5) / 32)) / Math.max(1, length)
    drag.u = dx * scale
    drag.v = dy * scale
    thumb.style.transform =
      'translate(' + drag.u * 31 + 'px,' + drag.v * 31 + 'px)'
  }
  function down(e) {
    if (e.button !== 0 || pinch || !active()) return
    const dock = e.currentTarget === pad
    if (drag) {
      if (dock || drag.dock || swimming() || e.pointerType !== 'touch') return
      canvas.setPointerCapture(e.pointerId)
      pinch = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        d: Math.max(12, Math.hypot(e.clientX - drag.px, e.clientY - drag.py)),
        base: zoom(),
      }
      drag.u = drag.v = 0
      return
    }
    cancelPath()
    const rect = pad.getBoundingClientRect()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag = {
      dock,
      id: e.pointerId,
      px: e.clientX,
      py: e.clientY,
      x: dock ? rect.left + rect.width / 2 : e.clientX,
      y: dock ? rect.top + rect.height / 2 : e.clientY,
      u: 0,
      v: 0,
    }
    pad.classList.add('held')
    if (dock) steer(e.clientX, e.clientY)
  }
  function move(e) {
    if (!drag) return
    if (e.pointerId === drag.id) {
      drag.px = e.clientX
      drag.py = e.clientY
      if (!pinch) steer(e.clientX, e.clientY)
    } else if (e.pointerId === pinch?.id) {
      pinch.x = e.clientX
      pinch.y = e.clientY
    }
    if (pinch)
      zoom(
        (pinch.base * Math.hypot(pinch.x - drag.px, pinch.y - drag.py)) /
          pinch.d,
      )
  }
  function up(e) {
    if (!drag || (drag.id !== e.pointerId && pinch?.id !== e.pointerId)) return
    const tapped =
      !pinch &&
      !drag.dock &&
      !drag.moved &&
      e.type === 'pointerup' &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8
    release()
    if (tapped) tap(e.clientX, e.clientY)
  }
  for (const surface of [canvas, pad]) {
    surface.onpointerdown = down
    surface.onpointermove = move
    surface.onpointerup =
      surface.onpointercancel =
      surface.onlostpointercapture =
        up
    surface.oncontextmenu = (e) => e.preventDefault()
  }
  // Follow a path in world coordinates. Clamp each step so a slow frame
  // cannot overshoot a corner or the finish line.
  function follow(dt, speed, v) {
    if (!route.length) return false
    const p = route[0],
      dx = p.x - pos.x,
      dz = p.z - pos.z,
      d = Math.hypot(dx, dz)
    pace = Math.min(speed, pace + dt * 19, Math.sqrt(30 * d))
    const amount = Math.min(d, pace * dt)
    if (!reduced)
      marker.scale.setScalar(1 + 0.13 * Math.sin(performance.now() * 0.009))
    const scale = amount / Math.max(0.00001, d)
    const x = pos.x + dx * scale,
      z = pos.z + dz * scale
    if (!swimming() && !free(x, z)) {
      cancelPath()
      v.set(0, 0, 0)
      return true
    }
    pos.set(x, 0, z)
    v.set(dx, 0, dz).setLength(pace)
    if (amount >= d) {
      pos.set(p.x, 0, p.z)
      route.shift()
      if (!route.length) {
        cancelPath()
        v.set(0, 0, 0)
      }
    }
    return true
  }
  return {
    reset,
    cancelPath,
    follow,
    get navigating() {
      return route.length > 0
    },
    get u() {
      return drag?.u || 0
    },
    get v() {
      return drag?.v || 0
    },
  }
}
