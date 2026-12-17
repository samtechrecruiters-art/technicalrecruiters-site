// Recognize an optional referral signal, never a person's chat, query, or URL.
// Only a platform label and expiry can pass between pages in the same tab.
(() => {
  const key='technical-recruiters.ai-referral';
  const sources=new Map([
    ['chatgpt.com','ChatGPT'],['chat.openai.com','ChatGPT'],
    ['claude.ai','Claude'],['grok.com','Grok'],['grok.x.ai','Grok']
  ]);
  const tags=new Map([...sources,['chatgpt','ChatGPT'],['claude','Claude'],['grok','Grok']]);
  const platforms=new Set(sources.values());
  const ttl=30*60*1000;
  const now=Date.now();
  let ref;
  try {if(document.referrer)ref=new URL(document.referrer)} catch {}
  const campaign=new URLSearchParams(location.search).get('utm_source')?.trim().toLowerCase();
  const direct=sources.get(ref?.hostname)||tags.get(campaign);
  let label=direct, until=now+ttl;
  try {
    if(direct) {
      sessionStorage.setItem(key,JSON.stringify({label,until}));
    } else if(ref?.origin===location.origin&&ref&&!campaign) {
      const prev=JSON.parse(sessionStorage.getItem(key)||'null');
      if(prev&&platforms.has(prev.label)&&Number.isFinite(prev.until)&&prev.until>now&&prev.until<=until) {
        label=prev.label;
        until=prev.until;
      } else sessionStorage.removeItem(key);
    } else sessionStorage.removeItem(key);
  } catch {} // The site and both forms also work with storage disabled.
  window.recruitingReferral=()=>Date.now()<until&&platforms.has(label)?label:'';
})();
