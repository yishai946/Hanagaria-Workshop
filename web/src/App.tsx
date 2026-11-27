import { useEffect, useMemo, useState } from 'react';
import { DEMO_PLAN } from '@shared/demoPlan';
import { normalizePlan } from '@shared/plan';
import type { Answer, PlanRequestSummary, RawPlan } from '@shared/types';
import { requestPlan, requestQuestions, type PlanRequest } from './api/plan.api';
import { addProject, deleteProject, listProjects, updateProject, useAuth, type Project } from './cloud/cloud';
import { AccountMenu } from './components/AccountMenu';
import { Brand } from './components/Brand';
import { store } from './lib/storage';
import { useHash } from './lib/useHash';
import { GeneratingPage, type GenState } from './pages/GeneratingPage';
import { HomePage } from './pages/HomePage';
import { ProjectPage } from './pages/ProjectPage';
import { QuestionsPage, type QaState } from './pages/QuestionsPage';

const PKEY = 'hanagaria-projects';
const loadProjects = () => store.get<Project[]>(PKEY, []);

export default function App() {
  const hash = useHash();
  const auth = useAuth();
  const [local, setLocal] = useState(loadProjects);
  const [cloud, setCloud] = useState<Project[] | null>(null); // null until the signed-in user's projects are loaded
  const userId = auth.user?.id;
  useEffect(() => {
    if (!userId) { setCloud(null); return; }
    let dead = false;
    listProjects().then((l) => !dead && setCloud(l)).catch(() => !dead && setCloud([]));
    return () => { dead = true; };
  }, [userId]);
  const loading = auth.loading || (!!userId && cloud === null);
  const projects = userId ? cloud || [] : local;
  const [version, setVersion] = useState(0); // remounts the project page after a revision
  const [gen, setGen] = useState<GenState | null>(null);
  const [lastReq, setLastReq] = useState<PlanRequest | null>(null); // keep the form filled if generation fails
  const [qa, setQa] = useState<QaState | null>(null); // clarifying questions step
  useEffect(() => setQa(null), [hash]); // navigating away leaves the questions screen
  const id = /^#\/p\/(.+)$/.exec(hash)?.[1];
  const raw: RawPlan | undefined = id === 'demo' ? DEMO_PLAN : projects.find((p) => p.id === id)?.plan;
  const plan = useMemo(() => (raw ? normalizePlan(raw) : null), [raw]);

  const saveLocal = (list: Project[]) => { setLocal(list); if (!store.set(PKEY, list)) alert('האחסון בדפדפן מלא — הפרויקט מוצג אך לא נשמר.'); };

  /** Designs a new project, or (with `replaceId`) applies a change request to an existing one and saves it in place. */
  const generate = async (req: PlanRequest, replaceId?: string) => {
    const ctrl = new AbortController();
    if (!replaceId) setLastReq(req);
    setGen({ ...req, log: [], parts: 0, steps: 0, started: Date.now(), ctrl, error: null, title: replaceId ? 'מעדכנים את התוכנית' : undefined });
    try {
      const out = await requestPlan(req, ({ event, data: d }) => setGen((g) => {
        if (!g) return g;
        if (event === 'status') return { ...g, log: g.log.at(-1)?.text !== d.text ? [...g.log, d].slice(-8) : g.log };
        return { ...g, parts: d.parts, steps: d.steps, title: d.title || g.title };
      }), ctrl.signal);
      let pid = replaceId;
      if (replaceId) {
        if (userId && replaceId !== 'demo') {
          try { await updateProject(replaceId, out); setCloud((c) => (c || []).map((p) => (p.id === replaceId ? { ...p, plan: out } : p))); }
          catch { pid = undefined; alert('העדכון בחשבון נכשל. הגרסה החדשה נשמרה כפרויקט חדש בדפדפן.'); }
        } else if (replaceId !== 'demo' && local.some((p) => p.id === replaceId)) saveLocal(loadProjects().map((p) => (p.id === replaceId ? { ...p, plan: out } : p)));
        else pid = undefined; // the demo (or a missing project) becomes a new project
        if (pid) { store.set(`hanagaria-custom-${pid}`, {}); store.set(`hanagaria-done-${pid}`, []); } // the new plan already includes the customization
      }
      if (!pid && userId) {
        try { const row = await addProject(out); setCloud((c) => [row, ...(c || [])]); pid = row.id; } catch { alert('השמירה בחשבון נכשלה. הפרויקט נשמר בדפדפן הזה בלבד.'); }
      }
      if (!pid) { pid = Date.now().toString(36); saveLocal([{ id: pid, createdAt: Date.now(), plan: out }, ...loadProjects()]); }
      setGen(null);
      setLastReq(null);
      setVersion((v) => v + 1);
      location.hash = `#/p/${pid}`;
    } catch (e) {
      if (ctrl.signal.aborted) return setGen(null);
      setGen((g) => g && { ...g, error: (e as Error).message });
    }
  };

  const ask = async (req: PlanRequest) => {
    const ctrl = new AbortController();
    setLastReq(req);
    setQa({ req, loading: true, ctrl });
    try {
      const q = await requestQuestions(req, ctrl.signal);
      if (!q.questions.length) { setQa(null); return generate(req); }
      setQa((cur) => cur && { req, ...q });
    } catch (e) {
      if (!ctrl.signal.aborted) setQa((cur) => cur && { req, error: (e as Error).message });
    }
  };

  const remove = (pid: string) => {
    if (!userId) return saveLocal(local.filter((p) => p.id !== pid));
    deleteProject(pid).then(() => setCloud((c) => (c || []).filter((p) => p.id !== pid))).catch(() => alert('המחיקה נכשלה. נסו שוב.'));
  };

  const revise = (pid: string, plan: RawPlan, message: string, focus: string[]) => {
    const r = (plan.request || {}) as Partial<PlanRequestSummary>;
    generate({ prompt: r.prompt || String(plan.title), image: null, city: r.city || '', difficulty: r.difficulty || 'קל', budget: r.budget || 'זול', answers: r.answers || [], revise: { plan, message, focus } }, pid);
  };

  if (id && id !== 'demo' && loading) return <div className="gen"><header className="topbar"><Brand /><AccountMenu auth={auth} /></header><div className="gen-body"><p className="muted">טוענים את הפרויקט…</p></div></div>;
  if (gen) return <GeneratingPage gen={gen} auth={auth} onCancel={() => { gen.ctrl.abort(); setGen(null); }} />;
  if (qa) return <QuestionsPage qa={qa} auth={auth} onBack={() => { qa.ctrl?.abort(); setQa(null); }} onDone={(answers: Answer[]) => { setQa(null); generate({ ...qa.req, answers }); }} />;
  if (plan && id) return <ProjectPage key={id + version} id={id} plan={plan} auth={auth} onRevise={(p, m, f) => revise(id, p, m, f)} />;
  return <HomePage initial={lastReq} projects={projects} auth={auth} onGenerate={ask} onDelete={remove} />;
}
