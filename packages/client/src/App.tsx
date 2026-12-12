import { useApp } from './store';
import { Toasts } from './components/Toasts';
import { GameScreen } from './screens/GameScreen';
import { EndScreen } from './screens/EndScreen';
import { GameProvider } from './hooks/useGame';
import { AudioBridge } from './audio/AudioBridge';
import { SoloHome } from './solo/SoloHome';
import { SoloControls } from './solo/SoloControls';
import './solo/solo.css';
import { IS_PEER } from './edition';
import { PeerHome } from './peer/PeerHome';
import { PeerControls } from './peer/PeerControls';

export function App() {
  const view = useApp((s) => s.view);
  const work = useApp(s => s.soloWork);
  const fr = useApp(s => s.lang) === 'fr';
  const visit = useApp((s) => s.soloVisit);

  const screen = view?.phase === 'finished' ? <EndScreen /> : <GameScreen />;
  return (
    <>
      <AudioBridge />
      <div className="game-shell" inert={!!work} aria-busy={!!work}>
      {view ? <GameProvider key={visit} view={view}>{IS_PEER ? <PeerControls>{screen}</PeerControls> : <><SoloControls />{screen}</>}</GameProvider> : IS_PEER ? <PeerHome /> : <SoloHome />}
      </div>
      {work && <div role="status" className="work-veil"><strong>{work === 'close' ?
        (fr ? 'Clôture des comptes…' : 'Closing the books…') : work === 'resume' ?
          (fr ? 'Vérification de la partie…' : 'Checking the save…') : (fr ? 'Préparation du marché…' : 'Preparing the market…')}</strong></div>}
      <Toasts />
    </>
  );
}
