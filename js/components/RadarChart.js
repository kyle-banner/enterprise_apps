function RadarChart({ data, selTeams, selDims, searchQuery, onHover, onClick }) {
  const { config, applications } = data;
  const { dimensions, teams }    = config;

  const radii  = React.useMemo(() => ringRadii(dimensions.length),  [dimensions.length]);
  const angles = React.useMemo(() => teamAngles(teams.length), [teams.length]);

  const cellMap = React.useMemo(() => {
    const m = {};
    applications.forEach(app => {
      const k = `${app.team}|${app.dimension}`;
      if (!m[k]) m[k] = [];
      m[k].push(app);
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
          a.team.toLowerCase().includes(q) ||
          a.dimension.toLowerCase().includes(q) ||
          (a.tags || []).some(t => t.toLowerCase().includes(q))
        )
        .map(a => a.id)
    );
  }, [searchQuery, applications]);

  return (
    <svg viewBox="0 0 900 900" className="chart-svg-wrap" style={{ display: 'block' }}>
      <defs>
        <radialGradient id="bgG" cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="#1e293b" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.85" />
        </radialGradient>
      </defs>

      <circle cx={CX} cy={CY} r={OUTER_R + 82} fill="url(#bgG)" />

      {/* Cells */}
      {dimensions.map((dim, dIdx) => {
        const iR = radii[dIdx], oR = radii[dIdx + 1];
        const dc = DIM_COLORS[dIdx] || DIM_COLORS[DIM_COLORS.length - 1];
        const dimActive = selDims.includes(dim);

        return teams.map((team, tIdx) => {
          const { start, end, mid } = angles[tIdx];
          const teamActive = selTeams.includes(team);
          const active     = dimActive && teamActive;
          const apps       = cellMap[`${team}|${dim}`] || [];
          const hasApps    = apps.length > 0;

          let fill, stroke, sw;
          if (hasApps && active) {
            fill = 'rgba(99,179,237,0.22)'; stroke = 'rgba(99,179,237,0.55)'; sw = 1;
          } else {
            fill   = active ? dc.ring : 'rgba(15,23,42,0.3)';
            stroke = active ? dc.stroke : 'rgba(51,65,85,0.4)';
            sw = 0.5;
          }

          const path = arcPath(iR, oR, start, end);
          const midR = (iR + oR) / 2;
          const ctr  = polar(midR, mid);

          const show  = apps.slice(0, 3);
          const extra = apps.length - 3;
          const offs  = iconOffsets(show.length);

          return (
            <g key={`${dIdx}-${tIdx}`}>
              <path d={path} fill={fill} stroke={stroke} strokeWidth={sw} />
              {active && show.map((app, iIdx) => {
                const { dx, dy } = offs[iIdx];
                const op = matchIds === null ? 1 : matchIds.has(app.id) ? 1 : 0.15;
                return (
                  <AppIcon
                    key={app.id} app={app}
                    x={ctr.x + dx} y={ctr.y + dy}
                    opacity={op}
                    onHover={onHover} onClick={onClick}
                  />
                );
              })}
              {active && extra > 0 && (
                <g transform={`translate(${(ctr.x + 20).toFixed(1)},${(ctr.y + 12).toFixed(1)})`}>
                  <circle r="10" fill="#1e3a5f" stroke="rgba(56,189,248,0.3)" strokeWidth="1" />
                  <text textAnchor="middle" dominantBaseline="central" fontSize="8.5" fontWeight="600"
                    fill="#7dd3fc" fontFamily="DM Mono,monospace" style={{ pointerEvents: 'none' }}>
                    +{extra}
                  </text>
                </g>
              )}
            </g>
          );
        });
      })}

      {/* Spoke lines */}
      {teams.map((_, i) => {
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

      {/* Dimension labels (top of chart, at each ring midpoint) */}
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
      {teams.map((team, tIdx) => {
        const { mid }  = angles[tIdx];
        const pt       = polar(LABEL_R, mid);
        const rot      = labelRotation(mid);
        const active   = selTeams.includes(team);
        const words    = team.split(' ');
        const split    = Math.ceil(words.length / 2);
        const l1       = words.slice(0, split).join(' ');
        const l2       = words.slice(split).join(' ');
        const fill     = active ? '#e2e8f0' : '#334155';

        return (
          <g key={`tl-${tIdx}`}
            transform={`translate(${pt.x.toFixed(2)},${pt.y.toFixed(2)}) rotate(${rot.toFixed(2)})`}>
            {l2
              ? <>
                  <text x={0} y={-7} textAnchor="middle" fontSize="10.5"
                    fontFamily="DM Sans,sans-serif" fontWeight="600" fill={fill}
                    letterSpacing="0.02em" style={{ pointerEvents: 'none', transition: 'fill 0.3s' }}>
                    {l1}
                  </text>
                  <text x={0} y={7} textAnchor="middle" fontSize="10.5"
                    fontFamily="DM Sans,sans-serif" fontWeight="600" fill={fill}
                    letterSpacing="0.02em" style={{ pointerEvents: 'none', transition: 'fill 0.3s' }}>
                    {l2}
                  </text>
                </>
              : <text x={0} y={0} textAnchor="middle" dominantBaseline="middle" fontSize="10.5"
                  fontFamily="DM Sans,sans-serif" fontWeight="600" fill={fill}
                  letterSpacing="0.02em" style={{ pointerEvents: 'none', transition: 'fill 0.3s' }}>
                  {team}
                </text>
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
