import { useState, useEffect } from 'react';
import { SECTOR_IDS, type BotLevel, type SectorId } from '@muchomoney/core';
import { getSavedSoloGameInfo, hasSavedSoloGame, resumeSoloGame, soloStorageAvailable, startSoloGame } from '../api';
import { GuideModal } from '../components/Guide';
import { LangSwitch } from '../components/LangSwitch';
import { ConfirmModal } from '../components/Modal';
import { SoundButton } from '../components/SoundButton';
import { useContent, useT, useUiLang } from '../i18n';
import { pushToast, useApp } from '../store';
import { SaveDialog } from './SoloControls';
import { cast, drawLineup } from './setup';
import { Prospectus } from './Prospectus';
import { SOLO_SAVE_KEY } from './session';
import { soloMessages } from './messages';

type World = 'classic' | 'hex' | 'square';
type Start = 'standard' | 'guided' | 'rematch';
type Quarters = 8 | 12 | 16 | 20 | 24;

export function SoloHome() {
  const lang = useUiLang();
  const m = soloMessages(lang);
  const t = useT();
  const content = useContent();
  const notice = useApp((s) => s.notice);
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('Synergix');
  const [sectorId, setSectorId] = useState<SectorId>('energy_drinks');
  const [botCount, setBotCount] = useState(3);
  const [botLevel, setBotLevel] = useState<BotLevel>('normal');
  const [mapMode, setMapMode] = useState<World>('classic');
  const [totalTurns, setTotalTurns] = useState<Quarters>(16);
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState<Start | null>(null);
  const [saveMode, setSaveMode] = useState<'export' | 'import' | null>(null);
  const [guide, setGuide] = useState(false);
  const fr = lang === 'fr';
  const [lineup, setLineup] = useState<number[]>([]);
  const [mixed, setMixed] = useState(false);
  const [, refresh] = useState(0);
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key !== SOLO_SAVE_KEY && event.key !== null) return;
      setReplace(null);
      refresh(n => n + 1);
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
  const rivals = cast(lang, botCount, botLevel, mixed, lineup);
  const description = {
    classic: fr ? 'Des villes et des zones. Idéal pour apprendre.' : 'Cities and regions. A good place to learn.',
    hex: fr ? 'Enchères et terrains. Chaque case compte.' : 'Land auctions. Every cell counts.',
    square: fr ? 'Survolez l’île et tracez vos livraisons.' : 'Fly over the island and trace deliveries.',
  };
  const saved = getSavedSoloGameInfo();
  const hasSave = hasSavedSoloGame();
  const storage = soloStorageAvailable();

  const start = async (kind: Start) => {
    setBusy(true);
    setReplace(null);
    try {
      const result = await startSoloGame({
        playerName: name.trim() || m.defaultName,
        companyName: companyName.trim() || 'Synergix',
        sectorId: kind !== 'standard' ? 'energy_drinks' : sectorId,
        botCount: kind !== 'standard' ? 2 : botCount,
        botLevel: kind === 'guided' ? 'intern' : kind === 'rematch' ? 'normal' : botLevel,
        mixed: kind === 'rematch' || (kind === 'standard' && mixed),
        lineup: kind === 'standard' ? lineup : undefined,
        mapMode: kind !== 'standard' ? 'classic' : mapMode,
        totalTurns: kind !== 'standard' ? 8 : totalTurns,
        lang,
        guided: kind === 'guided',
      });
      if (result && !result.ok) pushToast('bad', result.error ?? m.failed);
    } catch {
      pushToast('bad', m.failed);
    } finally {
      setBusy(false);
    }
  };

  const resume = async () => {
    setBusy(true);
    try {
      const result = await resumeSoloGame();
      if (result && !result.ok) pushToast('bad', result.error ?? m.failed);
    } catch {
      pushToast('bad', m.failed);
    } finally {
      setBusy(false);
    }
  };

  const requestStart = (kind: Start) => {
    if (hasSave) setReplace(kind);
    else void start(kind);
  };

  return (
    <main className="home solo-home">
      <div className="solo-banner">
        <span>{m.edition} · {m.atYourPace}</span>
        <div className="home-lang"><SoundButton /><LangSwitch /></div>
      </div>
      <header className="masthead">
        <h1 className="logo">Casholoco<span className="solo-title">Solo</span></h1>
        <div className="solo-pitch"><strong>{t.home.slogan}</strong><p>{m.intro}</p></div>
      </header>
      {notice && <div className="notice" role="status">{notice}</div>}
      {!storage && <p className="notice" role="status">{m.storageUnavailable}</p>}

      {hasSave && (
        <section className="home-card solo-resume" aria-labelledby="solo-resume-title">
          <div>
            <h2 id="solo-resume-title">{m.resumeTitle}</h2>
            {saved?.companyName && <b>{saved.companyName} · {m[saved.mapMode]}</b>}{saved && <p>{saved.phase === 'finished' ? m.finished : m.savedAt(saved.playerName, saved.turn, saved.totalTurns)}</p>}
          </div>
          <div className="row wrap">
            <button type="button" className="btn primary" disabled={busy} onClick={() => void resume()}>{m.resume}</button>
            <button type="button" className="btn ghost" disabled={busy} onClick={() => setSaveMode('export')}>{m.save}</button>
          </div>
        </section>
      )}

      <div className="solo-spread">
      <section className="solo-guided">
        <Prospectus world="classic" />
        <div className="guide-copy">
          <span className="solo-kicker">{fr ? 'Le premier conseil d’administration' : 'Your first board meeting'}</span>
          <h2>{fr ? 'Une usine, deux caisses.' : 'One factory, two wallets.'}</h2>
          <p>{fr ? 'Vendez vos premières canettes. Découvrez ce qui enrichit votre entreprise et ce qui vous enrichit, vous.' :
            'Sell your first cans. See what makes the company richer and what ends up in your pocket.'}</p>
          <button type="button" className="btn big" disabled={busy} onClick={() => requestStart('guided')}>{m.guided} <span aria-hidden>→</span></button>
          <p className="solo-terms">{m.guidedBody}</p>
        </div>
      </section>
      <section className="home-card solo-new-game" aria-labelledby="solo-new-title">
        <span className="solo-kicker">{fr ? 'Partie libre' : 'Custom game'}</span>
        <h2 id="solo-new-title">{fr ? 'Choisissez votre terrain' : 'Choose your world'}</h2>
        <div className="world-samples" role="group" aria-label={m.map}>
          {(['classic','hex','square'] as const).map(w => <button key={w} type="button" disabled={busy}
            onClick={() => setMapMode(w)} aria-pressed={mapMode === w} title={description[w]}>
            <Prospectus small world={w} /><span>{m[w]}</span>
          </button>)}
        </div>
        <p className="world-caption">{description[mapMode]}</p>
        <div className="solo-fields">
          <div className="field"><label htmlFor="solo-name">{m.name}</label><input id="solo-name" value={name} placeholder={m.namePlaceholder} maxLength={24} autoComplete="nickname" onChange={(e) => setName(e.target.value)} disabled={busy} /></div>
          <div className="field"><label htmlFor="solo-company">{m.company}</label><input id="solo-company" value={companyName} placeholder={m.companyPlaceholder} maxLength={40} autoComplete="organization" onChange={(e) => setCompanyName(e.target.value)} disabled={busy} /></div>
        </div>
        <details className="solo-settings">
          <summary>{m.settings}<span>{content.sectors[sectorId].name} · {rivals.length} {fr ? 'rivaux' : 'rivals'} · {mixed ? (fr ? 'mixte' : 'mixed') : m[botLevel].split(' — ')[0]} · {m.quarterCount(totalTurns)}</span></summary>
          <div className="solo-fields">
            <div className="field"><label htmlFor="solo-sector">{m.sector}</label><select id="solo-sector" value={sectorId} onChange={(e) => setSectorId(e.target.value as SectorId)} disabled={busy}>{SECTOR_IDS.map((sector) => <option value={sector} key={sector}>{content.sectors[sector].name}</option>)}</select></div>
            <div className="field"><label htmlFor="solo-bots">{m.botCount}</label><select id="solo-bots" value={botCount} onChange={(e) => setBotCount(Number(e.target.value))} disabled={busy}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}</select></div>
            <div className="field"><label htmlFor="solo-level">{m.difficulty}</label><select id="solo-level" value={mixed ? 'mix' : botLevel} onChange={(e) => { setMixed(e.target.value === 'mix'); if (e.target.value !== 'mix') setBotLevel(e.target.value as BotLevel); }} disabled={busy}><option value="intern">{m.intern}</option><option value="normal">{m.normal}</option><option value="expert">{m.expert}</option><option value="mix">{fr ? 'Mixte · patron puis stagiaire' : 'Mixed · boss then intern'}</option></select></div>
            <div className="field"><label htmlFor="solo-world">{m.map}</label><select id="solo-world" value={mapMode} onChange={(e) => setMapMode(e.target.value as World)} disabled={busy}><option value="classic">{m.classic}</option><option value="hex">{m.hex}</option><option value="square">{m.square}</option></select></div>
            <div className="field"><label htmlFor="solo-quarters">{m.quarters}</label><select id="solo-quarters" value={totalTurns} onChange={(e) => setTotalTurns(Number(e.target.value) as Quarters)} disabled={busy}>{([8, 12, 16, 20, 24] as const).map((n) => <option key={n} value={n}>{m.quarterCount(n)}</option>)}</select></div>
          </div>
          <div className="rival-list"><h3>{fr ? 'Autour de la table' : 'At the table'}</h3>
            <p>{fr ? 'PDG rivaux dans votre secteur au départ' : 'Other CEOs starting in your sector'} · <strong>{rivals.filter(r => r.bot.preferredSectors[0] === sectorId).length}</strong></p>
            {rivals.map(r => <div key={r.index}><strong>{r.bot.ceoName}</strong> · {content.sectors[r.bot.preferredSectors[0]].name} · {m[r.level].split(' — ')[0]}</div>)}
            <button type="button" className="btn ghost tiny" onClick={() => setLineup(drawLineup(content.bots.length, crypto.getRandomValues(new Uint32Array(1))[0]))}>
              {fr ? 'Tirer de nouveaux rivaux' : 'Draw new rivals'}
            </button>
            {lineup.length > 0 && <button type="button" className="btn tiny ghost" onClick={() => setLineup([])}>
              {fr ? 'Table habituelle' : 'Usual rivals'}
            </button>}
          </div>
        </details>
        <div className="solo-start-actions">
          <button type="button" className="btn primary big" disabled={busy} onClick={() => requestStart('standard')}>{busy ? m.preparing : m.newGame}</button>
        </div>
        <div className="solo-rematch">
          <button type="button" className="btn ghost" disabled={busy} onClick={() => requestStart('rematch')}>
            {fr ? 'Revanche contre ' : 'Rematch against '}{content.bots[0].ceoName}
          </button>
          <p>{fr ? 'Le même défi en 8 trimestres face à un petit patron et un stagiaire. Classique · Boissons.' :
            'A step up in 8 quarters against one small boss and one intern. Classic · Energy drinks.'}</p>
        </div>
      </section>
      </div>

      <section className="home-howto solo-howto">
        <article><h3>{m.atYourPace}</h3><p>{m.atYourPaceBody}</p></article>
        <article><h3>{m.local}</h3><p>{m.localBody}</p></article>
      </section>
      <div className="home-guide row wrap center"><button type="button" className="btn ghost" onClick={() => setGuide(true)}>{t.guide.open}</button><button type="button" className="btn ghost" onClick={() => setSaveMode('import')}>{m.import}</button></div>

      {replace && <ConfirmModal title={m.replaceTitle} message={m.replaceBody} confirmLabel={m.replaceConfirm} onConfirm={() => void start(replace)} onClose={() => setReplace(null)} />}
      {saveMode && <SaveDialog initialMode={saveMode} onClose={() => setSaveMode(null)} />}
      {guide && <GuideModal mapMode={mapMode} onClose={() => setGuide(false)} />}
    </main>
  );
}
