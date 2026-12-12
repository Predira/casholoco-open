import { useState } from 'react';
import { useGame } from '../../hooks/useGame';
import { startSoloGame } from '../../api';
import { IS_PEER } from '../../edition';
import { useFmt } from '../../fmt';
import { useUiLang } from '../../i18n';
import { useApp, pushToast } from '../../store';
import { soloReplay } from '../../solo/runtime';
import { ConfirmModal, Modal } from '../../components/Modal';
import { turningPoints } from '../game/ledger';
import { Challenge, NotebookPage } from '../game/Notebook';

export function Souvenir() {
  const { view, me } = useGame();
  const notes = useApp(s => s.notebook);
  const local = useApp(s => s.session?.token === 'local');
  const setup = !IS_PEER && local ? soloReplay() : null;
  const [turn, setTurn] = useState<number>();
  const [replay, setReplay] = useState<'same'|'mix'>();
  const lang = useUiLang();
  const fr = lang === 'fr';
  const fmt = useFmt();
  const moments = turningPoints(view, notes, fmt, fr);
  const run = async () => {
    if (!setup || !replay) return;
    const mixed = replay === 'mix';
    setReplay(undefined);
    const result = await startSoloGame({
      playerName:setup.name!, companyName:setup.companyName!, sectorId:setup.sectorId!,
      lang:setup.lang ?? lang, seed:setup.seed, botCount:mixed ? 2 : setup.botCount!,
      botLevel:mixed ? 'normal' : setup.botLevel ?? 'intern', mixed:mixed || setup.mixed,
      lineup:mixed ? [0,1] : setup.lineup, totalTurns:setup.totalTurns!, mapMode:setup.mapMode ?? 'classic',
      personalBest:mixed ? undefined : Math.max(me.netWorth, notes.personalBest ?? -Infinity),
    });
    if (!result.ok && result.error) pushToast('bad',result.error);
  };
  return <section className="souvenir">
    {moments.length > 0 && <>
      <h3>{fr ? 'Votre numéro souvenir' : 'Your souvenir edition'}</h3>
      <div className="souvenir-grid">
        {moments.map(m => <button key={m.title} type="button" onClick={() => setTurn(m.turn)}>
          <small>{fmt.date(m.turn,view.config.startYear)} ↗</small><strong>{m.title}</strong><span>{m.text}</span>
        </button>)}
      </div>
    </>}
    {turn !== undefined && <Modal title={fr ? 'Votre journal de bord' : 'Your logbook'} onClose={() => setTurn(undefined)} wide>
      <NotebookPage turn={turn} />
    </Modal>}
    {(notes.challenge || notes.potsJoined) && <Challenge />}
    {setup && <div className="end-replay">
      {notes.personalBest !== undefined && <p>{fr ? 'Écart avec votre record sur ce départ' : 'Compared with your best on this start'} · {fmt.signedMoney(me.netWorth-notes.personalBest,3)}</p>}
      <button className="btn primary" type="button" onClick={() => setReplay('same')}>
        {fr ? 'Rejouer le même départ' : 'Replay this start'}</button>
      <button className="btn ghost" type="button" onClick={() => setReplay('mix')}>{fr ? 'Revanche à deux rivaux' : 'Two-rival rematch'}</button>
    </div>}
    {replay && <ConfirmModal title={fr ? 'Repartir du premier trimestre ?' : 'Return to the first quarter?'}
      message={<>
        <p>{replay === 'same' ? (fr ? 'Même monde, même secteur, même graine et mêmes rivaux. Essayez de dépasser votre record de ' :
          'Same world, sector, seed and rivals. Try to beat your best of ') + fmt.money(Math.max(me.netWorth, notes.personalBest ?? -Infinity),3) + '.' :
          fr ? 'Même monde, secteur et durée. Un petit patron et un stagiaire composent votre nouvelle table.' :
            'Same world, sector and length. Face one small boss and one intern.'}</p>
        <p>{fr ? 'Votre sauvegarde sera remplacée. Pour garder ce numéro, copiez-le d’abord avec « Sauvegarde ».' :
          'This replaces your save. To keep this issue, copy your game first using Save.'}</p>
      </>}
      confirmLabel={fr ? 'Rejouer' : 'Replay'} onConfirm={() => void run()} onClose={() => setReplay(undefined)} />}
  </section>;
}
