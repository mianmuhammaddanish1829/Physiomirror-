export function isCheating(points) {
  const l = points?.[11], r = points?.[12]
  if (!l || !r || l.v < 0.5 || r.v < 0.5) return false
  const tilt = Math.atan2(Math.abs(l.y - r.y), Math.abs(l.x - r.x))
  return tilt * 180 / Math.PI > 10
}