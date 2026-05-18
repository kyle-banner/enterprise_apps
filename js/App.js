function App() {
  const [data,         setData]         = React.useState(null);
  const [selTeams,     setSelTeams]     = React.useState([]);
  const [selDims,      setSelDims]      = React.useState([]);
  const [search,       setSearch]       = React.useState('');
  const [spotlightApp, setSpotlightApp] = React.useState(null);
  const [tooltip,      setTooltip]      = React.useState({ app: null, pos: { x: 0, y: 0 } });
  const [drawer,       setDrawer]       = React.useState(null);
  const [showJson,     setShowJson]     = React.useState(false);
  const [loadErr,      setLoadErr]      = React.useState('');

  React.useEffect(() => {
    fetch('./data.json')
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(d  => { setData(d); setSelTeams(d.config.teams); setSelDims(d.config.dimensions); })
      .catch(e => setLoadErr(e.message));
  }, []);

  const loadData = d => {
    setData(d);
    setSelTeams(d.config.teams);
    setSelDims(d.config.dimensions);
    setSearch('');
    setSpotlightApp(null);
    setDrawer(null);
  };

  const onHover = React.useCallback((app, e) => {
    if (app && e) setTooltip({ app, pos: { x: e.clientX, y: e.clientY } });
    else          setTooltip({ app: null, pos: { x: 0, y: 0 } });
  }, []);

  const onClickApp = React.useCallback(app => {
    setDrawer(app);
    setTooltip({ app: null, pos: { x: 0, y: 0 } });
  }, []);

  if (loadErr) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh',
      flexDirection:'column', gap:12, color:'#f87171', fontFamily:'DM Mono,monospace', fontSize:14 }}>
      <div>Failed to load data.json</div>
      <div style={{ color:'#475569', fontSize:12 }}>{loadErr}</div>
      <div style={{ color:'#334155', fontSize:11, marginTop:8 }}>
        Serve this directory over HTTP — e.g. <code style={{color:'#38bdf8'}}>npx serve .</code>
      </div>
    </div>
  );

  if (!data) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh',
      color:'#38bdf8', fontFamily:'DM Mono,monospace', fontSize:13, gap:10 }}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{animation:'spin 1s linear infinite'}}>
        <circle cx="10" cy="10" r="8" stroke="rgba(56,189,248,0.25)" strokeWidth="2.5"/>
        <path d="M10 2a8 8 0 0 1 8 8" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round"/>
      </svg>
      Loading…
    </div>
  );

  return (
    <div className="app-wrap">
      <div className="app-header">
        <h1>{data.config.title}</h1>
        <p>{data.config.subtitle}</p>
      </div>

      <div className="toolbar">
        <input type="text" className="search-box" placeholder="Search apps…"
          value={search} onChange={e => setSearch(e.target.value)} />
        <MultiSelect label="Teams"      options={data.config.teams}      selected={selTeams} onChange={setSelTeams} />
        <MultiSelect label="Dimensions" options={data.config.dimensions} selected={selDims}  onChange={setSelDims}  />
        <AppSpotlight apps={data.applications} value={spotlightApp} onChange={setSpotlightApp} />
        <button className="btn" onClick={() => setShowJson(true)}>Load JSON</button>
        <div className="toolbar-right">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <circle cx="6" cy="6" r="5" stroke="#38bdf8" strokeWidth="1.4"/>
            <circle cx="6" cy="6" r="1.8" fill="#38bdf8"/>
          </svg>
          {data.applications.length} apps mapped
        </div>
      </div>

      <div className="chart-card">
        <RadarChart
          data={data}
          selTeams={selTeams}
          selDims={selDims}
          searchQuery={search}
          spotlightApp={spotlightApp}
          onHover={onHover}
          onClick={onClickApp}
        />
        <div className="legend">
          {data.config.dimensions.map((dim, i) => {
            const c = DIM_COLORS[i] || DIM_COLORS[DIM_COLORS.length - 1];
            return (
              <div key={dim} className="legend-item">
                <div className="legend-dot" style={{ background: c.swatch }} />
                {dim}
              </div>
            );
          })}
        </div>
      </div>

      <Tooltip app={tooltip.app} pos={tooltip.pos} />
      {drawer   && <Drawer app={drawer} onClose={() => setDrawer(null)} />}
      {showJson && <JsonModal onClose={() => setShowJson(false)} onLoad={loadData} />}
    </div>
  );
}

const _style = document.createElement('style');
_style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
document.head.appendChild(_style);

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
