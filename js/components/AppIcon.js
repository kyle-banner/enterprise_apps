function AppIcon({ app, x, y, opacity, onHover, onClick }) {
  const [err, setErr] = React.useState(false);
  const clipId = `c-${app.id}`;
  const url    = `https://www.google.com/s2/favicons?domain=${app.domain}&sz=32`;
  const bg     = iconColor(app.name);

  return (
    <g
      transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}
      style={{ cursor: 'pointer', opacity, transition: 'opacity 0.25s' }}
      onMouseEnter={e => onHover(app, e)}
      onMouseLeave={() => onHover(null, null)}
      onClick={() => onClick(app)}
    >
      <defs>
        <clipPath id={clipId}><circle r="13" /></clipPath>
      </defs>
      <circle r="14" fill="rgba(0,0,0,0.35)" cy="1.5" />
      <circle r="13" fill={err ? bg : '#1a2638'} clipPath={`url(#${clipId})`} />
      {err
        ? <text textAnchor="middle" dominantBaseline="central" fontSize="12" fontWeight="700"
            fill="white" fontFamily="DM Sans,sans-serif" style={{ pointerEvents: 'none' }}>
            {app.name[0]}
          </text>
        : <image href={url} x="-13" y="-13" width="26" height="26"
            clipPath={`url(#${clipId})`} onError={() => setErr(true)}
            style={{ pointerEvents: 'none' }} />
      }
      <circle r="13" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
    </g>
  );
}
