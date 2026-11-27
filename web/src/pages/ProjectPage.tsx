// The customer sees the finished piece and reshapes it (size, wood, finish, free-text changes).
import { Suspense, useMemo, useState } from 'react';
import type { Plan, RawPlan } from '@shared/types';
import type { Auth } from '../cloud/cloud';
import { AccountMenu } from '../components/AccountMenu';
import { Icon } from '../components/Icon';
import { RailBtn } from '../components/RailBtn';
import { applyCustom } from '../lib/customize';
import { DEFAULT_CUSTOM, type Custom } from '../lib/finishes';
import { store } from '../lib/storage';
import { arSupport } from '../three/arSupport';
import { Viewer3D } from '../three/LazyViewer';
import { ChangeBox } from '../components/ChangeBox';
import { CustomizePane, PartInfo } from '../components/panes';

const arKind = arSupport();

interface Props { id: string; plan: Plan; auth: Auth; onRevise: (plan: RawPlan, message: string, focus: string[]) => void }

export function ProjectPage({ id, plan: basePlan, auth, onRevise }: Props) {
  const [custom, setCustom] = useState<Custom>(() => ({ ...DEFAULT_CUSTOM, ...store.get(`hanagaria-custom-${id}`, {}) }));
  const updateCustom = (patch: Partial<Custom>) => setCustom((c) => { const n = { ...c, ...patch }; store.set(`hanagaria-custom-${id}`, n); return n; });
  const plan = useMemo(() => applyCustom(basePlan, custom), [basePlan, custom]);
  const [explode, setExplode] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [pan, setPan] = useState(false);
  const [recenter, setRecenter] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [arBusy, setArBusy] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const sel = selected ? plan.parts.find((p) => p.id === selected) : undefined;
  const d = plan.dimensions;

  const viewAR = async () => {
    const { openAR } = await import('../three/ar');
    if (!arKind) return;
    setArBusy(true);
    try { await openAR(plan, arKind); } catch { alert('לא הצלחתי לפתוח את תצוגת ה-AR. נסו שוב.'); } finally { setArBusy(false); }
  };
  const sendChange = (message: string) => {
    const { groups: _g, ...raw } = plan; // send what the customer sees (customization included); groups are derived
    onRevise({ ...raw, request: { ...plan.request, changes: [...(plan.request.changes || []), message] } }, message, sel ? [sel.name] : []);
  };

  return (
    <div className="project">
      <div className="stage">
        <Suspense fallback={<div className="stage-loading">טוען תלת־ממד…</div>}>
          {/* step = last: always the finished piece */}
          <Viewer3D plan={plan} step={plan.steps.length - 1} pan={pan} recenter={recenter} explode={explode} ghost={false} autoRotate={autoRotate} replay={0} selected={selected} onSelect={setSelected} />
        </Suspense>
        <div className={`tools ${toolsOpen ? 'open' : ''}`}>
          <button className="tools-fab" onClick={() => setToolsOpen(!toolsOpen)} aria-expanded={toolsOpen} aria-controls="view-tools" aria-label="כלי תצוגה">
            <Icon n={toolsOpen ? 'x' : 'tools'} s={22} />
          </button>
          <div className="rail gl" id="view-tools" role="toolbar" aria-label="כלי תצוגה" aria-orientation="vertical">
            <RailBtn icon="rotate" label="סיבוב אוטומטי" on={autoRotate} onClick={() => setAutoRotate(!autoRotate)} />
            <RailBtn icon="move" label="הזזת התצוגה" on={pan} onClick={() => setPan(!pan)} />
            <RailBtn icon="locate" label="מרכוז המודל" onClick={() => setRecenter((r) => r + 1)} />
            <RailBtn icon="ar" accent label={arBusy ? 'מכין את המודל…' : arKind ? 'AR בחדר שלי' : 'AR בחדר שלי · רק בטלפון או בטאבלט'}
              off={!arKind} disabled={arBusy} onClick={arKind ? viewAR : undefined} />
          </div>
        </div>
        <label className="explode gl">
          <Icon n="explode" s={18} /><span>פירוק לחלקים</span>
          <input type="range" min="0" max="1" step="0.01" value={explode} onChange={(e) => setExplode(+e.target.value)} aria-label="פירוק לחלקים" />
        </label>
      </div>

      <header className="proj-bar">
        <div className="proj-head">
          <a href="#/" className="round-btn" aria-label="חזרה לדף הבית"><Icon n="back" /></a>
          <div className="proj-title">
            <h1 title={plan.title}>{plan.title}</h1>
            {d.width > 0 && <span>{d.width}×{d.depth}×{d.height} ס״מ</span>}
          </div>
        </div>
        <div className="proj-actions"><AccountMenu auth={auth} /></div>
      </header>

      <aside className="panel gl" aria-label="התאמה אישית">
        <div className="pane">
          <CustomizePane base={basePlan} custom={custom} update={updateCustom} onApplyDims={sendChange} />
          <ChangeBox history={plan.request.changes || []} focus={sel?.name ?? null} onClearFocus={() => setSelected(null)} onSend={sendChange} />
        </div>
      </aside>

      {sel && <PartInfo plan={plan} part={sel} onClose={() => setSelected(null)} />}
    </div>
  );
}
