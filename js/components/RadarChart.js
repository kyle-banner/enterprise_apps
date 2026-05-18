function RadarChart({ data, selTeams, selDims, searchQuery, spotlightApp, onHover, onClick }) {
  const { config, applications } = data;
  const { dimensions } = config;

  const radii  = React.useMemo(() => ringRadii(dimensions.length), [dimensions.length]);

  // Angles are computed from the number of SELECTED teams so they always fill 360°.
  const angles = React.useMemo(() => teamAngles(selTeams.length), [selTeams.length]);

  const cellMap = React.useMemo(() => {
    const m = {};
    applications.forEach(app => {
      (app.placements || []).forEach(({ team, dimension }) => {
        const k = `${team}|${dimension}`;
        if (!m[k]) m[k] = [];
        m[k].push({ ...app, team, dimension });
      });
    });
    return m;
  }, [applications]);

  const matchIds = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      applications
        .filter(a =>
          a.name.toLowerCase().includes(q) ||
          (a.placements || []).some(p =>
            p.team.toLowerCase().includes(q) || p.dimension.toLowerCase().includes(q)
          ) ||
          (a.tags || []).some(t => t.toLowerCase().includes(q))
        )
        .map(a => a.id)
    );
  }, [searchQuery, applications]);

  const spotlightActive = !!spotlightApp;
  const isSingleTeam    = selTeams.length === 1;

  function iconOpacity(app) {
    const matchesSpotlight = !spotlightActive || app.name === spotlightApp;
    const matchesSearch    = matchIds === null  || matchIds.has(app.id);
    return (matchesSpotlight && matchesSearch) ? 1 : 0.08;
  }

  if (selTeams.length === 0) {
    return (
      <svg viewBox="0 0 900 900" className="chart-svg-wrap" style={{ display: 'block' }}>
        <circle cx={CX} cy={CY} r={OUTER_R + 82} fill="#0f172a" opacity="0.8" />
        <text x={CX} y={CY} textAnchor="middle" dominantBaseline="middle"
          fontSize="14" fontFamily="DM Sans,sans-serif" fill="#334155">
          No teams selected
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 900 900" className="chart-svg-wrap" style={{ display: 'block' }}>
      <defs>
        <radialGradient id="bgG" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#1e293b" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.85" />
        </radialGradient>
      </defs>

      <circle cx={CX} cy={CY} r={OUTER_R + 82} fill="url(#bgG)" />

      {/* Cells — only selected teams, expanding to fill the full 360° */}
      {dimensions.map((dim, dIdx) => {
        const iR = radii[dIdx], oR = radii[dIdx + 1];
        const dc = DIM_COLORS[dIdx] || DIM_COLORS[DIM_COLORS.length - 1];
        const dimActive = selDims.includes(dim);

        return selTeams.map((team, tIdx) => {
          const { start, end } = angles[tIdx];
          const apps       = cellMap[`${team}|${dim}`] || [];
          const hasApps    = apps.length > 0;
          const hasSpotlit = spotlightActive && apps.some(a => a.name === spotlightApp);

          let fill, stroke, sw;
          if (hasApps && dimActive) {
            if (spotlightActive) {
              if (hasSpotlit) {
                fill = 'rgba(245,158,11,0.18)'; stroke = 'rgba(245,158,11,0.7)'; sw = 1.5;
              } else {
                fill = 'rgba(99,179,237,0.05)'; stroke = 'rgba(99,179,237,0.15)'; sw = 0.5;
              }
            } else {
              fill = 'rgba(99,179,237,0.22)'; stroke = 'rgba(99,179,237,0.55)'; sw = 1;
            }
          } else {
            fill   = dimActive ? dc.ring : 'rgba(15,23,42,0.3)';
            stroke = dimActive ? dc.stroke : 'rgba(51,65,85,0.4)';
            sw = 0.5;
          }

          const isFullCircle = (end - start) >= 360;
          const midR        = (iR + oR) / 2;
          const ringWidth   = oR - iR;
          const { positions, overflow, badgePos } = arcPositions(apps.length, midR, start, end);

          return (
            <g key={`${dIdx}-${team}`}>
              {isFullCircle
                ? <circle cx={CX} cy={CY} r={midR} fill="none" stroke={fill} strokeWidth={ringWidth} />
                : <path d={arcPath(iR, oR, start, end)} fill={fill} stroke={stroke} strokeWidth={sw} />
              }
              {dimActive && apps.slice(0, positions.length).map((app, iIdx) => {
                const { x, y } = positions[iIdx];
                return (
                  <AppIcon
                    key={`${app.id}-${app.team}`} app={app}
                    x={x} y={y}
                    opacity={iconOpacity(app)}
                    onHover={onHover} onClick={onClick}
                  />
                );
              })}
              {dimActive && overflow > 0 && badgePos && (
                <g transform={`translate(${badgePos.x.toFixed(1)},${badgePos.y.toFixed(1)})`}>
                  <circle r="10" fill="#1e3a5f" stroke="rgba(56,189,248,0.3)" strokeWidth="1" />
                  <text textAnchor="middle" dominantBaseline="central" fontSize="8.5" fontWeight="600"
                    fill="#7dd3fc" fontFamily="DM Mono,monospace" style={{ pointerEvents: 'none' }}>
                    +{overflow}
                  </text>
                </g>
              )}
            </g>
          );
        });
      })}

      {/* Spoke lines — hidden when only one team (no dividers needed) */}
      {!isSingleTeam && selTeams.map((_, i) => {
        const inner = polar(INNER_R, angles[i].start);
        const outer = polar(OUTER_R, angles[i].start);
        return (
          <line key={`sp-${i}`}
            x1={inner.x.toFixed(2)} y1={inner.y.toFixed(2)}
            x2={outer.x.toFixed(2)} y2={outer.y.toFixed(2)}
            stroke="#94a3b8" strokeWidth="0.7" opacity="0.35"
          />
        );
      })}

      {/* Ring borders */}
      {radii.map((r, i) => (
        <circle key={`rb-${i}`} cx={CX} cy={CY} r={r}
          fill="none" stroke="rgba(148,163,184,0.13)" strokeWidth="0.7" />
      ))}

      {/* Dimension labels */}
      {dimensions.map((dim, dIdx) => {
        const midR = (radii[dIdx] + radii[dIdx + 1]) / 2;
        const pt   = polar(midR, 0);
        return (
          <g key={`dl-${dIdx}`}>
            <rect x={pt.x - 22} y={pt.y - 8} width={44} height={16} rx={4}
              fill="rgba(15,23,42,0.65)" />
            <text x={pt.x} y={pt.y} textAnchor="middle" dominantBaseline="middle"
              fontSize="8.5" fontFamily="DM Mono,monospace" fontWeight="500"
              fill="#64748b" letterSpacing="0.08em" style={{ pointerEvents: 'none' }}>
              {dim.toUpperCase()}
            </text>
          </g>
        );
      })}

      {/* Team labels */}
      {isSingleTeam ? (
        // Single team: centered at the top, horizontal, larger
        <text
          x={CX} y={CY - OUTER_R - 22}
          textAnchor="middle" dominantBaseline="middle"
          fontSize="13" fontFamily="DM Sans,sans-serif" fontWeight="600"
          fill="#e2e8f0" letterSpacing="0.03em"
          style={{ pointerEvents: 'none' }}
        >
          {selTeams[0]}
        </text>
      ) : selTeams.map((team, tIdx) => {
        const { mid } = angles[tIdx];
        const pt      = polar(LABEL_R, mid);
        const rot     = labelRotation(mid);
        const words   = team.split(' ');
        const split   = Math.ceil(words.length / 2);
        const l1      = words.slice(0, split).join(' ');
        const l2      = words.slice(split).join(' ');

        return (
          <g key={`tl-${team}`}
            transform={`translate(${pt.x.toFixed(2)},${pt.y.toFixed(2)}) rotate(${rot.toFixed(2)})`}>
            {l2
              ? <>
                  <text x={0} y={-7} textAnchor="middle" fontSize="10.5"
                    fontFamily="DM Sans,sans-serif" fontWeight="600" fill="#e2e8f0"
                    letterSpacing="0.02em" style={{ pointerEvents: 'none' }}>{l1}</text>
                  <text x={0} y={7} textAnchor="middle" fontSize="10.5"
                    fontFamily="DM Sans,sans-serif" fontWeight="600" fill="#e2e8f0"
                    letterSpacing="0.02em" style={{ pointerEvents: 'none' }}>{l2}</text>
                </>
              : <text x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize="10.5"
                  fontFamily="DM Sans,sans-serif" fontWeight="600" fill="#e2e8f0"
                  letterSpacing="0.02em" style={{ pointerEvents: 'none' }}>{team}</text>
            }
          </g>
        );
      })}

      {/* Center hub */}
      <circle cx={CX} cy={CY} r={INNER_R} fill="#131e2e" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
      <circle cx={CX} cy={CY} r={38}      fill="rgba(56,189,248,0.06)" stroke="rgba(56,189,248,0.18)" strokeWidth="1" />
      <text x={CX} y={CY} textAnchor="middle" dominantBaseline="middle" fontSize="8"
        fontFamily="DM Mono,monospace" fill="rgba(56,189,248,0.7)" fontWeight="500" letterSpacing="0.12em">
        ENTERPRISE
      </text>
    </svg>
  );
}
