// The customize panel and the part info card.
import { fmtCm, groupOf, materialName, partDims } from '@shared/plan';
import type { Part, Plan } from '@shared/types';
import { Icon } from './Icon';
import { baseDims, isCustomized } from '../lib/customize';
import { DEFAULT_CUSTOM, METAL_FINISHES, METAL_MATERIALS, WOOD_FINISHES, WOOD_MATERIALS, WOOD_TONES, type Custom, type Option } from '../lib/finishes';

function Swatches({ label, options, value, onPick }: { label: string; options: Option[]; value: string; onPick: (key: string) => void }) {
  return (
    <div className="cz-group" role="radiogroup" aria-label={label}>
      <span className="lbl">{label}</span>
      <div className="swatches">
        {options.map((o) => (
          <button key={o.key} type="button" role="radio" aria-checked={value === o.key} className={value === o.key ? 'on' : ''} onClick={() => onPick(o.key)}>
            {o.color ? <i style={{ background: o.color }} /> : null}{o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CustomizePane({ base, custom, update, onApplyDims }: { base: Plan; custom: Custom; update: (patch: Partial<Custom>) => void; onApplyDims: (msg: string) => void }) {
  const d0 = baseDims(base), d = custom.dims || d0;
  const hasDims = d0.width > 0 && d0.depth > 0 && d0.height > 0;
  const hasWood = base.parts.some((p) => WOOD_MATERIALS.has(p.material));
  const hasMetal = base.parts.some((p) => METAL_MATERIALS.has(p.material));
  const setDim = (k: 'width' | 'depth' | 'height', v: string) => update({ dims: { ...d, [k]: +v } });
  const resized = !!custom.dims && (['width', 'depth', 'height'] as const).some((k) => Math.round(d[k]) !== Math.round(d0[k]));
  const dimRows = [['width', 'רוחב'], ['depth', 'עומק'], ['height', 'גובה']] as const;
  return (
    <>
      <div className="cz-head"><h4>התאמה אישית</h4>
        {isCustomized(custom) && <button className="ghost-btn" onClick={() => update({ ...DEFAULT_CUSTOM })}>איפוס</button>}</div>
      {hasDims && (
        <div className="cz-group">
          <span className="lbl">מידות (ס״מ)</span>
          {dimRows.map(([k, l]) => (
            <label key={k} className="cz-dim"><span>{l}</span>
              <input type="range" min={Math.round(d0[k] * 0.5)} max={Math.round(d0[k] * 2)} step="1" value={Math.round(d[k])} onChange={(e) => setDim(k, e.target.value)} />
              <output>{Math.round(d[k])}</output></label>
          ))}
          {resized ? (
            <div className="note tip dims-note">
              <span>זו תצוגה בלבד: התכנון עדיין לפי {d0.width}×{d0.depth}×{d0.height}. אפשר לבדוק את הגודל ב-AR ואז לחשב מחדש.</span>
              <button className="ghost-btn" onClick={() => onApplyDims(`שנה את מידות הרהיט ל: רוחב ${Math.round(d.width)}, עומק ${Math.round(d.depth)}, גובה ${Math.round(d.height)} ס"מ. המודל כבר נמתח לתצוגה למידות האלה: תקן את מידות החלקים למידות מלאי אמיתיות וחיבורים תקינים, ועדכן רשימת חיתוך, קניות, מחירים ומידות בשלבים.`)}>
                <Icon n="spark" s={16} /> חשב מחדש לפי {Math.round(d.width)}×{Math.round(d.depth)}×{Math.round(d.height)}
              </button>
            </div>
          ) : <p className="fine">הפרופילים והלוחות שומרים על העובי שלהם, ורק האורך נמתח. גררו כדי לנסות גודל, ובדקו אותו ב-AR בגודל אמיתי.</p>}
        </div>
      )}
      {hasWood && <Swatches label="סוג עץ" options={WOOD_TONES} value={custom.wood} onPick={(k) => update({ wood: k })} />}
      {hasWood && <Swatches label="גימור עץ" options={WOOD_FINISHES} value={custom.woodFinish} onPick={(k) => update({ woodFinish: k })} />}
      {hasMetal && <Swatches label="גימור מתכת" options={METAL_FINISHES} value={custom.metal} onPick={(k) => update({ metal: k })} />}
      {!hasDims && !hasWood && !hasMetal && <p className="fine">אין מה להתאים בפרויקט הזה.</p>}
    </>
  );
}

export function PartInfo({ plan, part, onClose }: { plan: Plan; part: Part; onClose: () => void }) {
  const g = groupOf(plan, part.id);
  const [l, w, t] = [...partDims(part)].sort((a, b) => b - a) as [number, number, number];
  const round = part.shape === 'cylinder' || part.shape === 'tube';
  return (
    <div className="part-info gl" role="dialog" aria-label={part.name}>
      <button className="icon-btn" onClick={onClose} aria-label="סגור"><Icon n="x" s={14} /></button>
      <h3><span className="tag3d">{g.letter}</span> {part.name}</h3>
      <dl>
        <dt>אורך</dt><dd>{fmtCm(l)}</dd>
        <dt>{round ? 'קוטר' : 'רוחב'}</dt><dd>{fmtCm(w)}</dd>
        {!round && <><dt>עובי</dt><dd>{fmtCm(t)}</dd></>}
        <dt>חומר</dt><dd>{materialName(part.material)}</dd>
        <dt>כמות</dt><dd>{g.ids.length}</dd>
      </dl>
    </div>
  );
}
