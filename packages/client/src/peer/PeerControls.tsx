import { useState, type ReactNode } from 'react';
import { ConfirmModal } from '../components/Modal';
import { useUiLang } from '../i18n';
import { useFmt } from '../fmt';
import { useGame } from '../hooks/useGame';
import { LangSwitch } from '../components/LangSwitch';
import { ReportTable } from '../screens/game/ReportTable';
import { flushProductSaves } from '../productSaves';
import { pushToast } from '../store';
import { leavePeerGame, usePeerClient } from './client';
import { peerMessages } from './messages';
import './peer.css';

/** Render from the last redacted guest view. Unmounting the decision forms also dismisses their portals. */
function PeerReadOnly({ children, reconnecting }: { children?: ReactNode; reconnecting: boolean }) {
  const { view, myCompanies } = useGame();
  const m = peerMessages(useUiLang());
  const fmt = useFmt();
  if (view.phase === 'finished') return children;
  return <main className="page peer-readonly">
    <header>
      <LangSwitch />
      <h1>{m.readOnly}</h1>
      <strong>{fmt.date(view.turn, view.config.startYear)}</strong>
      <p>{reconnecting ? m.reconnectingBody : m.readOnlyBody}</p>
    </header>
    <h2>{m.standings}</h2>
    <ol>{[...view.players].sort((a, b) => b.netWorth - a.netWorth).map(player =>
      <li key={player.id}><span>{player.name}</span> <b>{fmt.money(player.netWorth)}</b></li>)}</ol>
    {myCompanies.length > 0 && <h2>{m.accounts}</h2>}
    {myCompanies.map(company => <section key={company.id}>
      <h3>{company.emoji} {company.name}</h3>
      {company.reports.length ? <ReportTable reports={company.reports} /> : <p>{m.noReport}</p>}
    </section>)}
  </main>;
}

export function PeerControls({ children }: { children?: ReactNode } = {}) {
  const state = usePeerClient();
  const m = peerMessages(useUiLang());
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const host = state.mode === 'host';
  const disconnected = state.phase === 'disconnected';
  const reconnecting = state.phase === 'reconnecting';
  const readOnly = disconnected || reconnecting;
  const leave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (!readOnly && !(await flushProductSaves())) { pushToast('bad', m.saveFailed); return; }
      leavePeerGame();
    } finally { setBusy(false); }
  };
  return <>
    <nav className="peer-toolbar" aria-label={m.edition}>
      <strong>Casholoco Direct</strong>
      <span className={readOnly ? 'peer-connection-lost' : 'muted'} role={readOnly ? 'status' : undefined}>{reconnecting ? m.reconnecting : disconnected ? m.connectionLost : host ? m.hostGame : m.guestGame}</span>
      <button type="button" className="btn tiny ghost" disabled={busy} onClick={() => disconnected ? void leave() : setConfirm(true)}>{host ? m.closeGame : m.leaveGame}</button>
    </nav>
    {confirm && !disconnected && <ConfirmModal title={host ? m.closeTitle : m.leaveTitle} message={host ? m.closeBody : m.leaveBody}
      confirmLabel={host ? m.closeGame : m.leaveGame} onClose={() => setConfirm(false)} onConfirm={() => void leave()} />}
    {readOnly && children ? <PeerReadOnly reconnecting={reconnecting}>{children}</PeerReadOnly> : children}
  </>;
}
