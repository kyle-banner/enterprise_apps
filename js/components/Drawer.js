function Drawer({ app, onClose }) {
  const [err, setErr] = React.useState(false);

  React.useEffect(() => { setErr(false); }, [app]);

  if (!app) return null;

  // app.team / app.dimension are the placement context the icon was clicked from.
  // app.placements has all placements for this app.
  const placements   = app.placements || [{ team: app.team, dimension: app.dimension }];
  const multipleTeams = placements.length > 1;

  const url = `https://www.google.com/s2/favicons?domain=${app.domain}&sz=64`;
  const bg  = iconColor(app.name);

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      <div className="drawer">
        <div className="drawer-top">
          <div className="drawer-fav">
            {err
              ? <div style={{ width:34, height:34, borderRadius:9, background:bg, display:'flex',
                  alignItems:'center', justifyContent:'center', color:'white', fontWeight:700, fontSize:18 }}>
                  {app.name[0]}
                </div>
              : <img src={url} onError={() => setErr(true)} alt={app.name} />
            }
          </div>
          <div className="drawer-meta">
            <div className="drawer-name">{app.name}</div>
            <a href={`https://${app.domain}`} target="_blank" rel="noopener noreferrer" className="drawer-domain">
              {app.domain}
            </a>
          </div>
          <button className="drawer-close" onClick={onClose}>×</button>
        </div>

        <div className="drawer-body">
          <div>
            <div className="drawer-section-label">
              {multipleTeams ? `Placements (${placements.length} teams)` : 'Classification'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {placements.map((p, i) => {
                const isCurrent = p.team === app.team && p.dimension === app.dimension;
                return (
                  <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="badge badge-team">{p.team}</span>
                    <span style={{ color: '#334155', fontSize: 10 }}>→</span>
                    <span className="badge badge-dim">{p.dimension}</span>
                    {multipleTeams && isCurrent && (
                      <span style={{ fontSize: 10, color: '#475569', fontFamily: 'DM Mono, monospace' }}>
                        ← here
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="drawer-section-label">Description</div>
            <p className="drawer-desc">{app.description}</p>
          </div>

          {app.tags && app.tags.length > 0 && (
            <div>
              <div className="drawer-section-label">Tags</div>
              <div className="tags-row">
                {app.tags.map(t => <span key={t} className="tag">{t}</span>)}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
