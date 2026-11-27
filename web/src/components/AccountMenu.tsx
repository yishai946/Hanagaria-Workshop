// The avatar + menu shown on every page: dark mode, sign in / out.
import { useEffect, useRef, useState } from 'react';
import { cloudEnabled, signInEmail, signInGoogle, signOut, type Auth } from '../cloud/cloud';
import { applyTheme, useTheme } from '../lib/theme';
import { Icon } from './Icon';

export function AccountMenu({ auth }: { auth: Auth }) {
  const user = auth.user;
  const email = user?.email || '';
  const pic = typeof user?.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : '';
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div className="profile" ref={root}>
      <button type="button" className="avatar-btn" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} aria-label="החשבון שלי">
        {pic ? <img src={pic} alt="" referrerPolicy="no-referrer" /> : user ? email.slice(0, 1).toUpperCase() || '?' : <Icon n="user" s={22} />}
      </button>
      {open && (
        <div className="menu gl" role="menu" aria-label="החשבון שלי">
          {user && <div className="menu-email" dir="ltr">{email}</div>}
          <div className="menu-row">
            <span><Icon n={theme === 'dark' ? 'moon' : 'sun'} s={18} /> מצב כהה</span>
            <button type="button" className="switch" role="switch" aria-checked={theme === 'dark'} aria-label="מצב כהה"
              onClick={() => applyTheme(theme === 'dark' ? 'light' : 'dark')} />
          </div>
          {cloudEnabled && !auth.loading && <hr className="menu-sep" />}
          {cloudEnabled && !auth.loading && (user
            ? <button type="button" role="menuitem" className="menu-item" onClick={() => { setOpen(false); signOut(); }}><Icon n="logout" s={18} /> התנתקות</button>
            : <button type="button" role="menuitem" className="menu-item" onClick={() => { setOpen(false); setLogin(true); }}><Icon n="login" s={18} /> התחברות</button>)}
        </div>
      )}
      {login && <AuthDialog onClose={() => setLogin(false)} />}
    </div>
  );
}

type Status = { s: 'idle' | 'busy' | 'ok' | 'err'; text?: string };

function AuthDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>({ s: 'idle' });
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  const run = async (fn: () => Promise<void>, okText: string) => {
    setStatus({ s: 'busy' });
    try { await fn(); setStatus({ s: 'ok', text: okText }); } catch (e) { setStatus({ s: 'err', text: (e as Error).message || 'משהו השתבש. נסו שוב.' }); }
  };
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal gl" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" className="icon-btn modal-x" onClick={onClose} aria-label="סגור"><Icon n="x" s={14} /></button>
        <div><h2 id="auth-title">התחברות</h2><p className="muted">התחברו כדי לשמור את העיצובים בחשבון ולפתוח אותם מכל מכשיר.</p></div>
        <button type="button" className="primary dark" onClick={() => run(signInGoogle, '')} disabled={status.s === 'busy'}>המשך עם Google</button>
        <span className="or">או</span>
        <form onSubmit={(e) => { e.preventDefault(); email.trim() && run(() => signInEmail(email.trim()), 'שלחנו קישור כניסה לאימייל שלכם. לחצו עליו כדי להתחבר.'); }}>
          <label className="sr" htmlFor="auth-email">אימייל</label>
          <input id="auth-email" type="email" required autoFocus dir="ltr" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="ghost-btn" disabled={status.s === 'busy'}>שלחו לי קישור</button>
        </form>
        {status.text && <p className={status.s === 'err' ? 'err' : 'ok-note'} role="status">{status.text}</p>}
      </div>
    </div>
  );
}
