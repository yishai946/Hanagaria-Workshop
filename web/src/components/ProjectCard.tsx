import { useMemo } from 'react';
import { normalizePlan } from '@shared/plan';
import type { RawPlan } from '@shared/types';
import { Icon } from './Icon';

interface Props { id: string; plan: RawPlan; badge?: string; date?: number; onDelete?: () => void }

export function ProjectCard({ id, plan: raw, badge, date, onDelete }: Props) {
  const plan = useMemo(() => normalizePlan(raw), [raw]);
  return (
    <div className="card gl">
      <a href={`#/p/${id}`} className="card-link">
        {badge && <div className="card-top"><span className="badge">{badge}</span></div>}
        <h3>{plan.title}</h3>
        <p>{plan.summary}</p>
        {plan.dimensions.width > 0 && <div className="card-meta"><span>{plan.dimensions.width}×{plan.dimensions.depth}×{plan.dimensions.height} ס״מ</span></div>}
        {date && <time>{new Date(date).toLocaleDateString('he-IL')}</time>}
      </a>
      {onDelete && <button className="icon-btn del" onClick={onDelete} aria-label="מחק פרויקט"><Icon n="trash" s={15} /></button>}
    </div>
  );
}
