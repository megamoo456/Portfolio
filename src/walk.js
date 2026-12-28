// Build a small navigation grid on the first obstructed tap. All collision
// checks use the same player footprint as manual movement.
export const playerRadius = 0.33

export function walkingRoutes(free, colliders) {
  const bounds = colliders.map(({ x, z, w, d }) => ({
    left: x - w / 2 - playerRadius,
    right: x + w / 2 + playerRadius,
    back: z - d / 2 - playerRadius,
    front: z + d / 2 + playerRadius,
  }))
  const step = 0.4,
    cols = 109,
    rows = 151,
    size = cols * rows
  const point = (i) => ({
    x: (i % cols) * step - 32,
    z: Math.floor(i / cols) * step - 30,
  })
  let open, parent, queue

  function clear(a, b) {
    // Clip the full segment against the expanded footprint of each prop.
    // Sampling at fixed intervals can miss a tiny overlap at a corner.
    const dx = b.x - a.x,
      dz = b.z - a.z
    for (const box of bounds) {
      if (
        Math.max(a.x, b.x) <= box.left ||
        Math.min(a.x, b.x) >= box.right ||
        Math.max(a.z, b.z) <= box.back ||
        Math.min(a.z, b.z) >= box.front
      )
        continue
      if (!dx || !dz) return false
      const x1 = (box.left - a.x) / dx,
        x2 = (box.right - a.x) / dx
      const z1 = (box.back - a.z) / dz,
        z2 = (box.front - a.z) / dz
      if (
        Math.max(Math.min(x1, x2), Math.min(z1, z2), 0) <
        Math.min(Math.max(x1, x2), Math.max(z1, z2), 1)
      )
        return false
    }
    return true
  }

  return (start, target) => {
    if (free(target.x, target.z) && clear(start, target)) return [target]
    if (!open) {
      open = new Uint8Array(size)
      parent = new Int32Array(size)
      queue = new Int32Array(size)
      for (let i = 0; i < size; i++) {
        const p = point(i)
        open[i] = Number(free(p.x, p.z))
      }
    }
    const origin =
      Math.round((start.z + 30) / step) * cols +
      Math.round((start.x + 32) / step)
    parent.fill(-1)
    let end = 0
    for (const dz of [-cols, 0, cols])
      for (const dx of [-1, 0, 1]) {
        const i = origin + dx + dz,
          p = point(i)
        if (
          open[i] &&
          Math.abs(start.x - p.x) < step * 1.6 &&
          clear(start, p)
        ) {
          queue[end++] = i
          parent[i] = i
        }
      }
    let best = -1,
      distance = Infinity
    for (let head = 0; head < end; head++) {
      const i = queue[head],
        x = i % cols
      const d =
        (x * step - 32 - target.x) ** 2 +
        (Math.floor(i / cols) * step - 30 - target.z) ** 2
      if (d < distance) {
        best = i
        distance = d
      }
      if (d < 0.04) break
      for (const j of [
        i - cols,
        i + cols,
        x ? i - 1 : -1,
        x < cols - 1 ? i + 1 : -1,
      ]) {
        if (open[j] && parent[j] === -1) {
          parent[j] = i
          queue[end++] = j
        }
      }
    }
    if (best < 0) return []
    const path = []
    for (let i = best; ; i = parent[i]) {
      path.push(point(i))
      if (parent[i] === i) break
    }
    // Skip intermediate grid points wherever the direct line is clear.
    const route = []
    let from = start
    for (let i = path.length - 1; i >= 0;) {
      if (!clear(from, path[i])) return []
      while (i > 0 && clear(from, path[i - 1])) i--
      from = path[i--]
      route.push(from)
    }
    return route
  }
}
