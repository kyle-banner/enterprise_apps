function polar(r, deg) {
  const rad = (deg - 90) * Math.PI / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

function arcPath(iR, oR, startDeg, endDeg) {
  const p1 = polar(iR, startDeg), p2 = polar(oR, startDeg);
  const p3 = polar(oR, endDeg),   p4 = polar(iR, endDeg);
  const lg = (endDeg - startDeg > 180) ? 1 : 0;
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `L ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `A ${oR} ${oR} 0 ${lg} 1 ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `L ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    `A ${iR} ${iR} 0 ${lg} 0 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function ringRadii(n) {
  const step = (OUTER_R - INNER_R) / n;
  return Array.from({ length: n + 1 }, (_, i) => INNER_R + i * step);
}

function teamAngles(n) {
  const step = 360 / n;
  return Array.from({ length: n }, (_, i) => ({
    start: i * step,
    end:   (i + 1) * step,
    mid:   (i + 0.5) * step,
  }));
}

function iconColor(name) {
  return ICON_COLORS[name.charCodeAt(0) % ICON_COLORS.length];
}

function labelRotation(midDeg) {
  const raw = midDeg - 90;
  return (raw > 90 && raw <= 270) ? raw + 180 : raw;
}

function iconOffsets(count) {
  if (count === 1) return [{ dx: 0, dy: 0 }];
  if (count === 2) return [{ dx: -14, dy: 0 }, { dx: 14, dy: 0 }];
  return [{ dx: -14, dy: 8 }, { dx: 14, dy: 8 }, { dx: 0, dy: -10 }];
}
