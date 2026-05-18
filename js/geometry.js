function polar(r, deg) {
  const rad = (deg - 90) * Math.PI / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

function arcPath(iR, oR, startDeg, endDeg) {
  // SVG arcs are undefined when start === end point (full circle).
  // Draw two 180° arcs per edge: outer CW + inner CCW gives the filled ring
  // via the nonzero winding rule.
  if (endDeg - startDeg >= 360) {
    const a = polar(oR, 0),  b = polar(oR, 180);
    const c = polar(iR, 0),  d = polar(iR, 180);
    return [
      `M ${a.x.toFixed(2)} ${a.y.toFixed(2)}`,
      `A ${oR} ${oR} 0 1 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`,
      `A ${oR} ${oR} 0 1 1 ${a.x.toFixed(2)} ${a.y.toFixed(2)}`,
      `M ${c.x.toFixed(2)} ${c.y.toFixed(2)}`,
      `A ${iR} ${iR} 0 1 0 ${d.x.toFixed(2)} ${d.y.toFixed(2)}`,
      `A ${iR} ${iR} 0 1 0 ${c.x.toFixed(2)} ${c.y.toFixed(2)}`,
    ].join(' ');
  }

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

// Place icons along the arc at midR, evenly spaced within the wedge.
// Returns { positions: [{x,y}], overflow: number, badgePos: {x,y}|null }
function arcPositions(count, midR, startAngle, endAngle) {
  const ICON_STEP_PX = 30; // arc-length per icon slot (diameter + gap)
  const MARGIN_DEG   = 3;  // keep icons away from spoke lines

  const usableStart    = startAngle + MARGIN_DEG;
  const usableEnd      = endAngle   - MARGIN_DEG;
  const midAngle       = (usableStart + usableEnd) / 2;
  const usableAngleRad = (usableEnd - usableStart) * Math.PI / 180;
  const arcLength      = midR * usableAngleRad;

  const maxSlots   = Math.max(1, Math.floor(arcLength / ICON_STEP_PX));
  const needsBadge = count > maxSlots;
  const iconCount  = needsBadge ? Math.max(1, maxSlots - 1) : count;
  const overflow   = count - iconCount;

  const stepDeg    = ICON_STEP_PX / midR * (180 / Math.PI);
  const totalItems = iconCount + (needsBadge ? 1 : 0);
  const totalSpan  = (totalItems - 1) * stepDeg;
  const groupStart = midAngle - totalSpan / 2;

  const positions = Array.from({ length: iconCount }, (_, i) =>
    polar(midR, groupStart + i * stepDeg)
  );
  const badgePos = needsBadge ? polar(midR, groupStart + iconCount * stepDeg) : null;

  return { positions, overflow, badgePos };
}
