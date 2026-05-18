function CheckMark() {
  return (
    <svg width="10" height="8" viewBox="0 0 10 8">
      <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MultiSelect({ label, options, selected, onChange }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef();

  React.useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const all    = selected.length === options.length;
  const toggle = opt => onChange(
    selected.includes(opt) ? selected.filter(s => s !== opt) : [...selected, opt]
  );
  const toggleAll = () => onChange(all ? [] : [...options]);

  const displayLabel = all
    ? `${label} (All)`
    : selected.length === 0 ? `${label} (None)` : `${label} (${selected.length})`;

  return (
    <div className="ms-wrap" ref={ref}>
      <div className="ms-trigger" onClick={() => setOpen(o => !o)}>{displayLabel} ▾</div>
      {open && (
        <div className="ms-dropdown">
          <div className={`ms-item${all ? ' active' : ''}`} onClick={toggleAll}>
            <div className={`ms-chk${all ? ' on' : ''}`}>{all && <CheckMark />}</div>
            <span>All</span>
          </div>
          {options.map(opt => {
            const on = selected.includes(opt);
            return (
              <div key={opt} className={`ms-item${on ? ' active' : ''}`} onClick={() => toggle(opt)}>
                <div className={`ms-chk${on ? ' on' : ''}`}>{on && <CheckMark />}</div>
                <span>{opt}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
