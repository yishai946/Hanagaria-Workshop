// Free-text change requests ("make the top 2 cm thicker"), optionally about a part selected in the 3D view.
import { useState } from 'react';
import { Icon } from './Icon';

const IDEAS = ['להוסיף מדף תחתון', 'להפוך את הרגליים לעבות יותר', 'להוסיף דלתות', 'להוסיף מגירה'];

interface Props { history: string[]; focus: string | null; onClearFocus: () => void; onSend: (message: string) => void }

export function ChangeBox({ history, focus, onClearFocus, onSend }: Props) {
  const [text, setText] = useState('');
  const send = () => { const m = text.trim(); if (m) onSend(m); };
  return (
    <div className="cz-group change">
      <span className="lbl">שינוי חופשי עם AI</span>
      {history.length > 0 && (
        <ul className="chat" aria-label="שינויים קודמים">{history.map((h, i) => <li key={i}>{h}</li>)}</ul>
      )}
      <div className="focus-row">
        {focus
          ? <span className="focus-chip"><span>מתייחס ל: <b>{focus}</b></span><button type="button" onClick={onClearFocus} aria-label="בטל סימון"><Icon n="x" s={12} /></button></span>
          : <span className="fine">טיפ: לחצו על חלק במודל כדי לסמן אותו כהקשר לבקשה.</span>}
      </div>
      <form className="change-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea id="change-text" rows={3} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }}
          placeholder={focus ? `מה לשנות ב"${focus}"?` : 'תארו מה לשנות: מידות, חומרים, תוספות…'} aria-label="תיאור השינוי" />
        <button className="primary" disabled={!text.trim()}>עדכן עיצוב <Icon n="send" s={18} /></button>
      </form>
      <div className="chips">{IDEAS.map((x) => <button type="button" key={x} onClick={() => setText(x)}>{x}</button>)}</div>
      <p className="fine">ה-AI משנה רק את מה שביקשתם. שינוי קטן לוקח בדרך כלל פחות מדקה.</p>
    </div>
  );
}
