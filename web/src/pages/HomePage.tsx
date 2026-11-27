// Home: the customer describes (or photographs) what they imagine.
import { useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent } from 'react';
import { DEMO_PLAN } from '@shared/demoPlan';
import { fileToImage, type PlanRequest, type UploadedImage } from '../api/plan.api';
import type { Auth, Project } from '../cloud/cloud';
import { AccountMenu } from '../components/AccountMenu';
import { BgModel } from '../components/BgModel';
import { Brand } from '../components/Brand';
import { Icon } from '../components/Icon';
import { ProjectCard } from '../components/ProjectCard';

const EXAMPLES = [
  'שולחן סלון מעץ אלון עם מדף תחתון, 120x60',
  'ספריית קיר פתוחה עם 5 מדפים, שחור מט ועץ',
  'ארון נעליים צר לכניסה עם דלתות',
  'שולחן אוכל לשישה, רגליים מתכת',
  'מיטת יחיד עם ראש מיטה מעץ',
];

interface Props {
  initial: PlanRequest | null;
  projects: Project[];
  auth: Auth;
  onGenerate: (req: PlanRequest) => void;
  onDelete: (id: string) => void;
}

export function HomePage({ initial, projects, auth, onGenerate, onDelete }: Props) {
  const [prompt, setPrompt] = useState(initial?.prompt || '');
  const [image, setImage] = useState<UploadedImage | null>(initial?.image || null);
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    try { setImage(await fileToImage(file)); } catch { alert('לא הצלחתי לקרוא את התמונה. נסו קובץ JPG או PNG.'); }
  };
  const submit = (e: FormEvent | KeyboardEvent) => {
    e.preventDefault();
    if (!prompt.trim() && !image) return;
    onGenerate({ prompt, image, city: '', difficulty: 'קשה', budget: 'רגיל' });
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); };

  return (
    <div className="home">
      <div className="home-stage"><BgModel /></div>
      <header className="topbar"><Brand sub="מעצבים את הרהיט שלכם" /><div className="top-actions"><a className="pill-link gl" href="#projects">העיצובים שלי</a><AccountMenu auth={auth} /></div></header>
      <section className="hero">
        <form className={`composer gl ${drag ? 'drag' : ''}`} onSubmit={submit}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop}>
          <div>
            <span className="eyebrow"><Icon n="spark" s={14} /> רואים את הרהיט לפני שהוא נבנה</span>
            <h1>מה מדמיינים?</h1>
            <p className="lead">תארו את הרהיט או העלו תמונה השראה. תקבלו מודל תלת־ממדי שאפשר לשנות בו כל פרט: מידות, עץ, צבע וגימור, ולראות אותו בחדר שלכם.</p>
          </div>
          <label className="sr" htmlFor="prompt">מה תרצו שנבנה?</label>
          <textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4}
            placeholder="לדוגמה: ארון נעליים מעץ אלון, רוחב 80, גובה 100, עם 3 מדפים ודלתות..."
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e); }} />
          {image && (
            <div className="thumb"><img src={image.preview} alt="התמונה שהועלתה" />
              <button type="button" className="icon-btn" onClick={() => setImage(null)} aria-label="הסר תמונה"><Icon n="x" s={14} /></button></div>
          )}
          <div className="composer-row">
            <button type="button" className="ghost-btn" onClick={() => fileRef.current?.click()}><Icon n="image" /> {image ? 'החלף תמונה' : 'העלו תמונת השראה'}</button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
            <button className="primary" disabled={!prompt.trim() && !image}>הצג את הרהיט <Icon n="next" /></button>
          </div>
          <div className="chips">{EXAMPLES.map((x) => <button type="button" key={x} onClick={() => setPrompt(x)}>{x}</button>)}</div>
        </form>
        <span className="drag-hint"><Icon n="rotate" s={18} /> גוררים את המודל לסיבוב</span>
      </section>

      <section className="library" id="projects">
        <h2>העיצובים שלי</h2>
        <div className="cards">
          <ProjectCard id="demo" plan={DEMO_PLAN} badge="דוגמה" />
          {projects.map((p) => <ProjectCard key={p.id} id={p.id} plan={p.plan} date={p.createdAt} onDelete={() => confirm(`למחוק את "${String(p.plan.title)}"?`) && onDelete(p.id)} />)}
        </div>
      </section>
    </div>
  );
}
