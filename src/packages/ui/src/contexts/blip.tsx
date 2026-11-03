import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { classBuilder } from '../utils/class-builder';

export type BlipColor = 'orange' | 'green';

export type ShowBlipOptions = {
  text: string;
  color: BlipColor;
};

type BlipContextValue = {
  /** Shows a persistent blip, or updates the blip with this key in place. */
  show: (key: string, options: ShowBlipOptions) => void;
  /** Closes this blip. With text, shows a green completion message for one second first. */
  success: (key: string, text?: string) => void;
};

type ActiveBlip = ShowBlipOptions & {
  key: string;
  phase: 'visible' | 'success' | 'closing';
};

const BlipContext = createContext<BlipContextValue | null>(null);
const SUCCESS_NOTICE_MS = 1_000;
// Keep this in sync with the exit animation in _blip.scss.
const EXIT_ANIMATION_MS = 180;

function Blip({
  blip,
  onClose,
  onRemove,
}: {
  blip: ActiveBlip;
  onClose: (blip: ActiveBlip) => void;
  onRemove: (blip: ActiveBlip) => void;
}) {
  useEffect(() => {
    if (blip.phase === 'visible') return;
    const timeout = window.setTimeout(
      () => (blip.phase === 'success' ? onClose(blip) : onRemove(blip)),
      blip.phase === 'success' ? SUCCESS_NOTICE_MS : EXIT_ANIMATION_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [blip, onClose, onRemove]);

  return (
    <div
      className={classBuilder(
        {
          'blip--closing': blip.phase === 'closing',
          'blip--orange': blip.color === 'orange',
          'blip--green': blip.color === 'green',
        },
        'blip text-b-s text-inverse',
      )}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-hidden={blip.phase === 'closing'}
    >
      <span className="blip__dot" aria-hidden="true" />
      {blip.text}
    </div>
  );
}

export function BlipProvider({ children }: { children: ReactNode }) {
  const [blips, setBlips] = useState<ActiveBlip[]>([]);

  const show = useCallback((key: string, options: ShowBlipOptions) => {
    setBlips((current) => {
      const next: ActiveBlip = { ...options, key, phase: 'visible' };
      return current.some((blip) => blip.key === key)
        ? current.map((blip) => (blip.key === key ? next : blip))
        : [next, ...current];
    });
  }, []);

  const success = useCallback((key: string, text?: string) => {
    setBlips((current) =>
      current.map((blip) =>
        blip.key === key && blip.phase !== 'closing'
          ? {
              ...blip,
              text: text || blip.text,
              color: text ? 'green' : blip.color,
              phase: text ? 'success' : 'closing',
            }
          : blip,
      ),
    );
  }, []);

  // Match the original entry so an old timer cannot close a newly updated blip.
  const close = useCallback((expected: ActiveBlip) => {
    setBlips((current) =>
      current.map((blip) => (blip === expected ? { ...blip, phase: 'closing' } : blip)),
    );
  }, []);

  const remove = useCallback((expected: ActiveBlip) => {
    setBlips((current) => current.filter((blip) => blip !== expected));
  }, []);

  const value = useMemo(() => ({ show, success }), [show, success]);

  return (
    <BlipContext.Provider value={value}>
      {children}
      <div className="blip__viewport">
        {blips.map((blip) => (
          <Blip key={blip.key} blip={blip} onClose={close} onRemove={remove} />
        ))}
      </div>
    </BlipContext.Provider>
  );
}

export function useBlip() {
  const context = useContext(BlipContext);
  if (!context) throw new Error('useBlip must be used within BlipProvider');
  return context;
}
