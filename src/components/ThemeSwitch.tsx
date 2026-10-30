import { useState } from 'react';
import { applyTheme, getTheme, type Theme } from '../lib/theme';
import { Icon, type IconName } from './icons';

const OPTIONS: { id: Theme; label: string; icon: IconName }[] = [
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
  { id: 'system', label: 'Auto', icon: 'monitor' },
];

/** Light, dark, or follow the device ("Auto"). Remembered in this browser. */
export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(getTheme);
  const pick = (t: Theme) => { setTheme(t); applyTheme(t); };
  return (
    <div className="theme" role="group" aria-label="Colour theme">
      {OPTIONS.map((o) => (
        <button key={o.id} aria-pressed={theme === o.id} title={o.id === 'system' ? 'Match this device' : o.label} onClick={() => pick(o.id)}>
          <Icon name={o.icon} /><span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
