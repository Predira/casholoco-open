import { useEffect, useRef, useState } from 'react';
import { exportSoloGame, importSoloGame, leaveRoom, resumeSoloGame, soloStorageAvailable } from '../api';
import { SoundButton } from '../components/SoundButton';
import { LangSwitch } from '../components/LangSwitch';
import { openHelp } from '../tutorialStore';
import { Modal } from '../components/Modal';
import { useT, useUiLang } from '../i18n';
import { flushProductSaves } from '../productSaves';
import { pushToast } from '../store';
import { decodeSoloSave, saveInfo } from './session';
import { soloConflict } from './runtime';
import { useApp } from '../store';
import { soloMessages } from './messages';

export function SaveDialog({ onClose, initialMode = 'export' }: { onClose: () => void; initialMode?: 'export' | 'import' }) {
  const m = soloMessages(useUiLang());
  const [mode, setMode] = useState(initialMode);
  const [saved] = useState(() => exportSoloGame());
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const input = mode === 'import' && text.trim().endsWith('}') ? decodeSoloSave(text) : null;
  const summary = input && saveInfo(input.state, input.saveId);

  const importSave = async () => {
    if (busy || !text.trim()) return;
    setBusy(true);
    setError(null);
    try {
      if (!(await flushProductSaves())) {
        setError(m.saveBeforeLeavingFailed);
        return;
      }
      const result = await importSoloGame(text);
      if (!result.ok) setError(result.error || m.failed);
      else onClose();
    } catch {
      setError(m.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={m.transfer} onClose={onClose} wide>
      <div className="stack solo-save-dialog">
        <div className="row wrap" role="group" aria-label={m.transfer}>
          <button type="button" className={`btn ${mode === 'export' ? 'primary' : 'ghost'}`} aria-pressed={mode === 'export'} onClick={() => { setMode('export'); setError(null); }}>{m.export}</button>
          <button type="button" className={`btn ${mode === 'import' ? 'primary' : 'ghost'}`} aria-pressed={mode === 'import'} onClick={() => { setMode('import'); setError(null); }}>{m.import}</button>
        </div>
        <p>{mode === 'export' ? m.exportHelp : m.importHelp}</p>
        {mode === 'export' && !saved ? <p className="notice">{m.noSave}</p> : (
          <label className="field" htmlFor="solo-save-text">
            <span>{m.savedText}</span>
            <textarea ref={field} id="solo-save-text" spellCheck={false} autoComplete="off" readOnly={mode === 'export'} value={mode === 'export' ? saved ?? '' : text} placeholder={mode === 'import' ? m.importPlaceholder : undefined} onChange={(e) => setText(e.target.value)} />
          </label>
        )}
        {summary && <p className="transfer-summary" role="status">
          <strong>{summary.companyName} · {m[summary.mapMode]}</strong> · {m.savedAt(summary.playerName,summary.turn,summary.totalTurns)}
        </p>}
        {error && <p className="notice" role="alert">{error}</p>}
        <div className="row wrap">
          {mode === 'export' ? saved && <button type="button" className="btn primary" onClick={() => { field.current?.focus(); field.current?.select(); }}>{m.selectAll}</button> : <button type="button" className="btn primary" disabled={busy || !text.trim()} onClick={() => void importSave()}>{busy ? m.preparing : m.importPlay}</button>}
        </div>
      </div>
    </Modal>
  );
}

export function SoloControls() {
  const m = soloMessages(useUiLang());
  const [saveOpen, setSaveOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const t = useT();
  const fr = useUiLang() === 'fr';
  const view = useApp(s => s.view);
  const [conflict, setConflict] = useState(soloConflict);
  useEffect(() => {
    const check = () => setConflict(soloConflict());
    check();
    window.addEventListener('storage', check);
    return () => window.removeEventListener('storage', check);
  }, [view]);
  const storage = soloStorageAvailable();
  const run = async (action: 'home' | 'save') => {
    if (busy) return;
    setBusy(true);
    try {
      if (!conflict && !(await flushProductSaves())) {
        pushToast('bad', m.saveBeforeLeavingFailed);
        return;
      }
      if (action === 'home') await leaveRoom();
      else setSaveOpen(true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <nav className="solo-toolbar" aria-label={m.playingSolo}>
        <div className="solo-utilities"><LangSwitch /><SoundButton />
          <button type="button" className="btn-icon help-btn" onClick={openHelp} aria-label={t.guide.title}>?</button>
        </div>
        <span className="solo-toolbar-label">Casholoco <strong>Solo</strong></span>
        <span className={`solo-save-status ${storage ? '' : 'warn'}`}>{storage ? m.savedAutomatically : m.storageUnavailable}</span>
        <div className="row">
          <button type="button" className="btn tiny ghost" disabled={busy} onClick={() => void run('save')}>{m.save}</button>
          <button type="button" className="btn tiny ghost" disabled={busy} onClick={() => void run('home')} title={m.homeTitle}>{m.home}</button>
        </div>
      </nav>
      {conflict && <div className="save-conflict" role="alert">{fr ?
        'Un autre onglet a modifié la partie. Copiez cette version avec « Sauvegarde » ou revenez à l’accueil pour ouvrir la dernière.' :
        'Another tab changed the game. Copy this version with Save or return home to open the latest one.'}
        <button type="button" className="btn tiny ghost" onClick={() => setSaveOpen(true)}>{fr ? 'Copier ma version' : 'Copy my version'}</button>
        <button type="button" className="btn tiny ghost" onClick={() => void leaveRoom().then(resumeSoloGame)}>{fr ? 'Ouvrir la dernière partie' : 'Open the latest game'}</button>
      </div>}
      {saveOpen && <SaveDialog onClose={() => setSaveOpen(false)} />}
    </>
  );
}
