export function Brand({ sub = 'מדריכי הרכבה בתלת־ממד' }: { sub?: string }) {
  return (
    <a className="brand" href="#/">
      <svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l18 10v20L24 44 6 34V14z" fill="#ff6a2b" stroke="#1d1b18" strokeWidth="3" strokeLinejoin="round" /><path d="M6 14l18 10 18-10M24 24v20" fill="none" stroke="#1d1b18" strokeWidth="3" strokeLinejoin="round" /></svg>
      <span><b>הנגרייה</b><small>{sub}</small></span>
    </a>
  );
}
