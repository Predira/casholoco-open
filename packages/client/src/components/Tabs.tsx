import { DeskIcon } from './DeskIcon';
import { useState, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useT, useUiLang } from '../i18n';
import { usePublishedHeight } from '../hooks/usePublishedHeight';

export interface TabDef<K extends string> {
  id: K;
  label: ReactNode;
  /** Pastille : `true` pour « nouveau », ou ce qu'elle signale. */
  badge?: boolean | string;
}

interface Props<K extends string> {
  tabs: TabDef<K>[];
  active: K;
  onChange: (id: K) => void;
  /** Nom de la liste d'onglets pour les lecteurs d'écran. */
  ariaLabel?: string;
  /** Barre de la partie : collée sous la barre du jeu, sa hauteur publiée en `--tabs-h` (0 quand elle ne colle pas). */
  sticky?: boolean;
  idPrefix?: string;
  panelId?: string;
}

export function Tabs<K extends string>({ tabs, active, onChange, ariaLabel, sticky = false, idPrefix, panelId }: Props<K>) {
  const t = useT();
  const newLabel = t.common.newBadge;
  const [more, setMore] = useState(false);
  const primary = sticky && idPrefix === 'game-tab';
  const compact = primary && !more;
  const moreButton = useRef<HTMLButtonElement>(null);
  const hiddenAlert = tabs.slice(3).some(item => item.badge);
  const secondary = tabs.slice(3).some(item => item.id === active);
  const fr = useUiLang() === 'fr';
  const deferredFocus = useRef<K | null>(null);
  const generatedId = useId();
  const prefix = idPrefix ?? generatedId;
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!primary || !more) return;
    const dismiss = (event: Event) => { if (!ref.current?.contains(event.target as Node)) setMore(false); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [primary, more]);
  useLayoutEffect(() => {
    if (!deferredFocus.current) return;
    const button = ref.current?.querySelector<HTMLButtonElement>(`[id="${prefix}-${deferredFocus.current}"]`);
    deferredFocus.current = null;
    (button?.offsetWidth ? button : moreButton.current)?.focus({ preventScroll:true });
  }, [active, more, prefix]);
  usePublishedHeight(ref, sticky ? '--tabs-h' : null, true);
  useLayoutEffect(() => {
    const nav = ref.current;
    const selected = nav?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!nav || !selected || nav.scrollWidth <= nav.clientWidth) return;
    const bounds = nav.getBoundingClientRect();
    const item = selected.getBoundingClientRect();
    // Reveal horizontal keyboard/programmatic navigation without changing the page's saved scroll position.
    if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right;
    else if (item.left < bounds.left) nav.scrollLeft -= bounds.left - item.left;
  }, [active]);
  return (
    <nav ref={ref} className={primary ? 'tabs tabs-sticky desk-tabs' : sticky ? 'tabs tabs-sticky' : 'tabs'}
      data-open={more} data-secondary={secondary}
      onKeyDown={event => {
        if (more && event.key === 'Escape') { setMore(false); moreButton.current?.focus(); }
      }} role="tablist" aria-label={ariaLabel}>
      {tabs.map((t, i) => (
        <button
          key={t.id}
          data-section={i < 3 ? 'main' : 'extra'}
          type="button"
          role="tab"
          id={`${prefix}-${t.id}`}
          aria-controls={panelId}
          aria-selected={t.id === active}
          tabIndex={t.id === active ? 0 : -1}
          className={`tab${t.id === active ? ' active' : ''}`}
          onClick={() => { if (more) deferredFocus.current = t.id; setMore(false); onChange(t.id); }}
          onKeyDown={(event) => {
            const index = tabs.findIndex((item) => item.id === t.id);
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
              : event.key === 'ArrowRight' ? (index + 1) % tabs.length
                : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : -1;
            if (next < 0) return;
            event.preventDefault();
            if (primary) {
              deferredFocus.current = tabs[next].id;
              setMore(next >= 3);
            }
            ref.current?.querySelector<HTMLButtonElement>(`[id="${prefix}-${tabs[next].id}"]`)?.focus({ preventScroll: true });
            onChange(tabs[next].id);
          }}
        >
          {primary && <DeskIcon name={t.id} />}
          <span className="tab-caption">{t.label}</span>
          {t.badge && <span className="tab-badge" aria-label={typeof t.badge === 'string' ? t.badge : newLabel} title={typeof t.badge === 'string' ? t.badge : undefined} />}
        </button>
      ))}
      {primary && <button type="button" ref={moreButton} aria-expanded={more}
        role={compact && secondary ? 'tab' : undefined} aria-selected={compact && secondary ? true : undefined}
        aria-controls={compact && secondary ? panelId : undefined}
        aria-label={compact && secondary ? `${tabs.find(item => item.id === active)?.label} · ${fr ? 'Plus' : 'More'}` : undefined}
        onKeyDown={event => {
          if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
          const i = tabs.findIndex(item => item.id === active);
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length-1 :
            (i + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
          event.preventDefault();
          deferredFocus.current = tabs[next].id;
          setMore(next >= 3);
          onChange(tabs[next].id);
        }}
        className="desk-more" onClick={() => setMore(!more)}>
        <DeskIcon name={compact && secondary ? active : 'more'} />
        {more ? (fr ? 'Fermer' : 'Close') : secondary ? <span>{tabs.find(item => item.id === active)?.label} ▾</span> : (fr ? 'Plus' : 'More')}
        {compact && hiddenAlert && <span className="tab-badge" aria-label={newLabel} />}
      </button>}
    </nav>
  );
}
