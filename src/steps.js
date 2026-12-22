export function createStepCounter() {
  let count = 0, last = null
  return points => {
    const l = points?.[27], r = points?.[28], hip = points?.[23]
    if (!l || !r || !hip || l.v < 0.5 || r.v < 0.5) return count
    const limit = Math.abs(l.y - hip.y) * 0.08
    const diff = l.y - r.y
    const foot = diff > limit ? 'right' : diff < -limit ? 'left' : null
    if (foot && foot !== last) { count++; last = foot }
    return count
  }
}