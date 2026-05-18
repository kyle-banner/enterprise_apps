function Tooltip({ app, pos }) {
  if (!app) return null;
  const w    = 228;
  const margin = 14;
  let left = pos.x + 14;
  if (left + w > window.innerWidth - margin) left = pos.x - w - 10;
  let top = pos.y - 12;
  if (top < margin) top = pos.y + 18;

  return (
    <div className="tooltip" style={{ left, top }}>
      <div className="tt-name">{app.name}</div>
      <div className="tt-badges">
        <span className="badge badge-dim">{app.dimension}</span>
        <span className="badge badge-team">{app.team}</span>
      </div>
      <div className="tt-desc">{app.description}</div>
    </div>
  );
}
