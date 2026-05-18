function AppSpotlight({ apps, value, onChange }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef();

  React.useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Unique app names sorted, with a count of how many teams each appears in
  const { names, teamCount } = React.useMemo(() => {
    const counts = {};
    apps.forEach(a => {
      if (!counts[a.name]) counts[a.name] = new Set();
      (a.placements || []).forEach(p => counts[a.name].add(p.team));
    });
    return {
      names:     Object.keys(counts).sort(),
      teamCount: Object.fromEntries(Object.entries(counts).map(([n, s]) => [n, s.size])),
    };
  }, [apps]);

  const select = name => { onChange(name === value ? null : name); setOpen(false); };
  const clear  = ()   => { onChange(null); setOpen(false); };

  return (
    <div className="ms-wrap" ref={ref}>
      <div
        className="ms-trigger"
        style={value ? { borderColor: '#f59e0b', color: '#f59e0b' } : {}}
        onClick={() => setOpen(o => !o)}
      >
        {value ? `Spotlight: ${value}` : 'Spotlight App'} ▾
      </div>
      {open && (
        <div className="ms-dropdown" style={{ minWidth: 230 }}>
          <div className={`ms-item${!value ? ' active' : ''}`} onClick={clear}>
            <span style={{ color: !value ? '#38bdf8' : '#94a3b8' }}>All Apps</span>
          </div>
          <div style={{ borderTop: '1px solid #2d3f55', margin: '4px 2px' }} />
          {names.map(name => {
            const count      = teamCount[name];
            const isSelected = value === name;
            return (
              <div
                key={name}
                className={`ms-item${isSelected ? ' active' : ''}`}
                style={{ justifyContent: 'space-between' }}
                onClick={() => select(name)}
              >
                <span style={{ color: isSelected ? '#f59e0b' : undefined }}>{name}</span>
                {count > 1 && (
                  <span style={{
                    fontSize: 10, fontFamily: 'DM Mono, monospace',
                    background: 'rgba(245,158,11,0.12)', color: '#f59e0b',
                    border: '1px solid rgba(245,158,11,0.25)',
                    borderRadius: 999, padding: '1px 7px', marginLeft: 10, flexShrink: 0,
                  }}>
                    {count} teams
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
