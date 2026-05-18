function JsonModal({ onClose, onLoad }) {
  const [text, setText] = React.useState('');
  const [err,  setErr]  = React.useState('');

  const submit = () => {
    try {
      const d = JSON.parse(text);
      if (!d.config || !d.applications)
        throw new Error('JSON must have "config" and "applications" keys.');
      if (!Array.isArray(d.config.teams) || !Array.isArray(d.config.dimensions))
        throw new Error('"config.teams" and "config.dimensions" must be arrays.');
      onLoad(d);
      onClose();
    } catch (e) {
      setErr(e.message);
    }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <h2>Load JSON Data</h2>
        <p>Paste your JSON configuration to re-render the radar chart.</p>
        <textarea
          value={text}
          onChange={e => { setText(e.target.value); setErr(''); }}
          placeholder={'{\n  "config": { "title": "...", "dimensions": [...], "teams": [...] },\n  "applications": [...]\n}'}
          spellCheck={false}
        />
        {err && <div className="modal-err">⚠ {err}</div>}
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={submit}>Load &amp; Render</button>
        </div>
      </div>
    </div>
  );
}
