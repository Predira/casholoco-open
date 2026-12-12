import type { Notebook } from '../notebook';
import {
  BOT_LEVELS, PLAYER_COLORS, SECTOR_IDS, applyAction, createGame, getContent, getPlayerView, resolveTurn,
  type Action, type ActionResult, type BotLevel, type GameState, type Lang, type LobbyPlayer, type PlayerView, type SectorId,
} from '@muchomoney/core';
import { decodeSoloSave, encodeSoloSave, saveInfo, SOLO_PLAYER_ID, SOLO_SAVE_KEY, SOLO_SAVE_VERSION, SOLO_TURNS, type SoloSave, type SoloSaveInfo, type SoloStorage } from './session';

import { cast, type SoloSetup } from './setup';
import type { TutorialState } from '../tutorial';

export type { SoloSaveInfo, SoloStorage } from './session';
export { SOLO_PLAYER_ID, SOLO_SAVE_KEY, SOLO_TURNS } from './session';

export interface SoloOptions {
  name?: string;
  companyName?: string;
  sectorId?: SectorId;
  botCount?: number;
  botLevel?: BotLevel;
  mapMode?: 'classic' | 'hex' | 'square';
  totalTurns?: typeof SOLO_TURNS[number];
  seed?: number;
  lineup?: number[];
  mixed?: boolean;
  lang?: Lang;
}

type ViewListener = (view: PlayerView | null) => void;
export interface SoloImportResult { ok: boolean; message: string; view?: PlayerView }

function browserStorage(): SoloStorage | null {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

function randomSeed(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') return crypto.getRandomValues(new Uint32Array(1))[0];
  return (Date.now() ^ Math.floor(Math.random() * 0x100000000)) >>> 0;
}

function newSaveId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `solo-${Date.now().toString(36)}-${randomSeed().toString(36)}`;
}

function cleanName(value: string | undefined, fallback: string): string {
  return (typeof value === 'string' ? value.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40) : '') || fallback;
}

const messages = {
  fr: {
    conflict: 'La sauvegarde a changé dans un autre onglet. Copiez cette version ou revenez à l’accueil pour ouvrir la dernière.',
    noGame: 'Aucune partie solo en cours.',
    stale: 'Ce trimestre est déjà clôturé. Vérifiez les nouvelles valeurs avant de recommencer.',
    finished: 'La partie est terminée. Vous pouvez consulter les résultats ou en lancer une nouvelle.',
    closed: 'Le trimestre est clôturé.',
    invalid: 'Cette sauvegarde est invalide ou appartient à une autre version. Votre partie actuelle est conservée.',
    restored: 'Partie restaurée.',
    error: 'Le trimestre n’a pas pu être clôturé. La partie a été conservée ; vous pouvez réessayer.',
  },
  en: {
    conflict: 'Another tab changed the save. Copy this version or return home to open the latest one.',
    noGame: 'No solo game is running.',
    stale: 'That quarter has already closed. Check the latest values before trying again.',
    finished: 'The game has finished. You can read the results or start a new game.',
    closed: 'Quarter closed.',
    invalid: 'This save is invalid or belongs to another version. Your current game has been kept.',
    restored: 'Game restored.',
    error: 'The quarter could not close. Your game has been kept; you can try again.',
  },
} as const;

/** Browser-independent local authority, reusable in tests and future editions. */
export function createSoloRuntime(storage: SoloStorage | null = browserStorage()) {
  let state: GameState | null = null;
  let saveId: string | null = null;
  let listener: ViewListener | null = null;
  let memorySave: string | null = null;
  let storageAvailable = storage !== null;
  let uiLang: Lang = 'fr';
  let validatedRaw: string | null | undefined;
  let validatedSave: SoloSave | null = null;

  const text = () => messages[state?.config.lang ?? uiLang];
  const currentView = () => state ? getPlayerView(state, SOLO_PLAYER_ID) : null;
  const publish = () => {
    const view = currentView();
    listener?.(view);
    return view;
  };
  let baseline: string | null = null;
  let setup: SoloSetup | undefined;
  let tutorial: TutorialState | undefined;
  let notebook: Notebook | undefined;
  let getNotebook: ((room: string) => Notebook | undefined) | undefined;
  let restoring = false;
  let getTutorial: (() => TutorialState) | undefined;
  const context = () => {
    const current = restoring ? undefined : getTutorial?.();
    return { setup, notebook: (!restoring && saveId ? getNotebook?.(saveId) : undefined) ?? notebook, tutorial: current?.room === saveId ? current : tutorial };
  };
  // Compare the entire last committed snapshot. Turn numbers alone miss same-quarter trades.
  // All browser writers additionally share an exclusive Web Lock where supported.
  const read = () => {
    if (!storage || !storageAvailable) return memorySave;
    try { return storage.getItem(SOLO_SAVE_KEY); }
    catch { storageAvailable = false; return memorySave; }
  };
  const stale = () => !!state && read() !== baseline && storageAvailable;
  const persist = () => {
    if (!state || !saveId) return;
    const extra = context();
    memorySave = encodeSoloSave(state, saveId, extra);
    validatedRaw = memorySave;
    validatedSave = { format: 'casholoco-solo', version: SOLO_SAVE_VERSION, playerId: SOLO_PLAYER_ID, saveId, state, ...extra };
    if (storage && storageAvailable) {
      try { storage.setItem(SOLO_SAVE_KEY, memorySave); }
      catch { storageAvailable = false; }
    }
    baseline = memorySave;
  };
  let previewRaw: string | null = null;
  let preview: SoloSaveInfo | null = null;
  const peek = () => {
    const raw = read();
    if (raw !== previewRaw) {
      previewRaw = raw;
      const save = raw === validatedRaw ? validatedSave : raw && decodeSoloSave(raw);
      preview = save ? saveInfo(save.state, save.saveId) : null;
    }
    return preview;
  };
  const validated = (raw: string | null) => {
    if (raw === validatedRaw) return validatedSave;
    validatedRaw = raw;
    validatedSave = null;
    if (raw === null) return null;
    const save = decodeSoloSave(raw);
    if (!save) return null;
    // A structurally valid but inconsistent save must never replace a playable session.
    try {
      getPlayerView(save.state, SOLO_PLAYER_ID);
      const probe = JSON.parse(JSON.stringify(save.state)) as GameState;
      if (probe.phase === 'playing') resolveTurn(probe);
      if (!decodeSoloSave(encodeSoloSave(probe, save.saveId))) return null;
      validatedSave = save;
      return save;
    } catch { return null; }
  };

  return {
    setSoloViewListener(next: ViewListener | null): void { listener = next; },
    peekSoloSave: peek,
    soloConflict: stale,
    connectNotebook(reader: (room: string) => Notebook | undefined): void { getNotebook = reader; },
    restoredNotebook(): Notebook | undefined { return notebook; },
    saveNotes(): void { if (state && !stale()) persist(); },
    connectTutorial(reader: () => TutorialState): void { getTutorial = reader; },
    restoredTutorial(): TutorialState | undefined { return tutorial; },
    soloReplay(): SoloOptions | null {
      if (!state || !setup) return null;
      const { seed, mapMode, totalTurns, botLevel, lang } = state.config;
      return { ...setup, seed, mapMode: mapMode ?? 'classic', totalTurns: totalTurns as SoloOptions['totalTurns'],
        name: state.players[SOLO_PLAYER_ID].name, botCount: setup.lineup.length, botLevel, lang };
    },
    getSoloView(): PlayerView | null { return currentView(); },
    getSoloSaveId(): string | null { return saveId ?? validated(read())?.saveId ?? null; },
    startSolo(options: SoloOptions = {}): PlayerView {
      const previous = read();
      uiLang = options.lang === 'en' ? 'en' : 'fr';
      const bots = getContent(uiLang).bots;
      const botCount = Math.min(bots.length, 7, Math.max(1, Math.round(Number.isFinite(options.botCount) ? options.botCount! : 3)));
      const botLevel = BOT_LEVELS.includes(options.botLevel!) ? options.botLevel! : 'intern';
      const mapMode = options.mapMode === 'hex' || options.mapMode === 'square' ? options.mapMode : 'classic';
      const totalTurns = SOLO_TURNS.includes(options.totalTurns!) ? options.totalTurns! : 16;
      const rivals = cast(uiLang, botCount, botLevel, options.mixed, options.lineup);
      const players: LobbyPlayer[] = [{
        id: SOLO_PLAYER_ID,
        name: cleanName(options.name, uiLang === 'en' ? 'You' : 'Vous'),
        companyName: cleanName(options.companyName, 'Synergix'),
        sectorId: SECTOR_IDS.includes(options.sectorId!) ? options.sectorId! : 'energy_drinks',
        isBot: false, connected: true, color: PLAYER_COLORS[0],
      }, ...rivals.map(({ bot, level }, i) => ({
        id: `bot${i + 1}`, name: bot.ceoName, companyName: bot.companyName, sectorId: bot.preferredSectors[0],
        botPersonalityId: bot.id, botLevel: level, isBot: true, connected: true, color: PLAYER_COLORS[(i + 1) % PLAYER_COLORS.length],
      }))];
      // Create first so a failed setup cannot discard the running game or its save.
      const next = createGame({
        seed: Number.isFinite(options.seed) ? options.seed! : randomSeed(),
        totalTurns, turnSeconds: 0, startYear: 2027, lang: uiLang, botLevel, allowBotTakeover: false,
        ...(mapMode !== 'classic' ? { mapMode, terrainAssignment: 'fair', industryRules: 'network' } : {}),
      }, players);
      if (read() !== previous) throw new Error(text().conflict);
      setup = { companyName: players[0].companyName!, sectorId: players[0].sectorId, lineup: rivals.map(r => r.index), mixed: !!options.mixed };
      tutorial = notebook = undefined;
      state = next;
      saveId = newSaveId();
      persist();
      return publish()!;
    },
    hasSoloSave(): boolean { return validated(read()) !== null; },
    getSoloSaveInfo(): SoloSaveInfo | null { const saved = validated(read()); return saved ? saveInfo(saved.state, saved.saveId) : null; },
    resumeSolo(): PlayerView | null {
      const raw = read();
      const saved = validated(raw);
      if (!saved || raw !== read()) return null;
      baseline = memorySave = raw;
      setup = saved.setup;
      tutorial = saved.tutorial;
      notebook = saved.notebook;
      state = JSON.parse(JSON.stringify(saved.state)) as GameState;
      saveId = saved.saveId;
      state.players[SOLO_PLAYER_ID].connected = true;
      state.players[SOLO_PLAYER_ID].ready = false;
      return publish();
    },
    applySoloAction(action: Action, turn?: number): ActionResult {
      if (!state) return { ok: false, message: text().noGame };
      if (turn !== undefined && turn !== state.turn) return { ok: false, message: text().stale };
      if (stale()) return { ok: false, message: text().conflict };
      const next = structuredClone(state);
      const result = applyAction(next, SOLO_PLAYER_ID, action);
      if (result.ok) {
        if (stale()) return { ok: false, message: text().conflict };
        state = next;
        persist();
        publish();
      }
      return result;
    },
    advanceSoloTurn(turn?: number): ActionResult {
      if (!state) return { ok: false, message: text().noGame };
      if (turn !== undefined && turn !== state.turn) return { ok: false, message: text().stale };
      if (state.phase === 'finished') return { ok: false, message: text().finished };
      if (stale()) return { ok: false, message: text().conflict };
      let next: GameState;
      try {
        next = JSON.parse(JSON.stringify(state)) as GameState;
        resolveTurn(next);
      } catch { return { ok: false, message: text().error }; }
      if (stale()) return { ok: false, message: text().conflict };
      state = next;
      persist();
      publish();
      return { ok: true, message: text().closed };
    },
    leaveSolo(): void { state = null; saveId = null; setup = tutorial = undefined; publish(); },
    exportSoloSave(): string | null { return state && saveId ? encodeSoloSave(state, saveId, context()) : read(); },
    importSoloSave(raw: string, lang: Lang = uiLang): SoloImportResult {
      const previous = read();
      const save = validated(raw);
      if (!save) return { ok: false, message: messages[lang].invalid };
      if (read() !== previous) return { ok: false, message: messages[lang].conflict };
      setup = save.setup;
      tutorial = save.tutorial;
      notebook = save.notebook;
      state = JSON.parse(JSON.stringify(save.state)) as GameState;
      saveId = save.saveId;
      uiLang = state.config.lang ?? lang;
      state.players[SOLO_PLAYER_ID].connected = true;
      state.players[SOLO_PLAYER_ID].ready = false;
      restoring = true;
      try { persist(); } finally { restoring = false; }
      return { ok: true, message: text().restored, view: publish()! };
    },
    deleteSoloSave(): void {
      memorySave = null;
      validatedRaw = undefined;
      validatedSave = null;
      if (storage) {
        try { storage.removeItem(SOLO_SAVE_KEY); storageAvailable = true; }
        catch { storageAvailable = false; }
      }
    },
    soloStorageAvailable(): boolean { return storageAvailable; },
  };
}

const runtime = createSoloRuntime();
export const {
  connectNotebook, restoredNotebook, saveNotes,
  soloConflict, peekSoloSave, connectTutorial, restoredTutorial, soloReplay,
  setSoloViewListener, getSoloView, getSoloSaveId, startSolo, resumeSolo, hasSoloSave, getSoloSaveInfo, applySoloAction,
  advanceSoloTurn, leaveSolo, exportSoloSave, importSoloSave, deleteSoloSave, soloStorageAvailable,
} = runtime;
