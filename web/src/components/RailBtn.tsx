import { Icon } from './Icon';

interface Props { icon: Parameters<typeof Icon>[0]['n']; label: string; on?: boolean; off?: boolean; accent?: boolean; disabled?: boolean; onClick?: () => void }

/** One button of the 3D view tool rail (used by the project page). */
export function RailBtn({ icon, label, on, off, accent, disabled, onClick }: Props) {
  return (
    <button type="button" className={`rail-btn ${on ? 'on' : ''} ${off ? 'off' : ''} ${accent ? 'accent' : ''}`} onClick={onClick} disabled={disabled}
      aria-pressed={on} aria-disabled={off || undefined} aria-label={label}>
      <Icon n={icon} s={20} /><span aria-hidden="true">{label}</span>
    </button>
  );
}
