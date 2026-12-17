'use strict';
const menu=document.getElementById('menu'), toggle=document.getElementById('toggle');
function menuState(open) {
  toggle.setAttribute('aria-expanded',String(open));menu.classList.toggle('open',open);
}
toggle.addEventListener('click',()=>menuState(!menu.classList.contains('open')));
document.addEventListener('click',event=>{
  if(!toggle.contains(event.target))menuState(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&menu.classList.contains('open')){menuState(false);toggle.focus()}
});
const intake=document.getElementById('intake'),candidate=document.getElementById('candidate-form'),company=document.getElementById('company-form');
const modalTitle=intake.querySelector('h2'),audience=document.getElementById('audience'),context=document.getElementById('context');
let opener, inquiryPage='/';
function showInquiry(link, page='/', role=''){
  const isCandidate=link.dataset.open==='candidate';
  opener=menu.contains(link)&&toggle.offsetWidth?toggle:link;
  candidate.hidden=!isCandidate;company.hidden=isCandidate;
  audience.textContent=isCandidate?'For candidates':'For companies';
  modalTitle.textContent=isCandidate?'Explore roles':'Start a search';
  context.textContent=isCandidate?'Share your LinkedIn profile or a short summary. We’ll compare your experience with open roles and email you the result. It’s free.':'A working title is enough to start. Tell us what the hire needs to accomplish and we’ll follow up by email.';
  if(link.hasAttribute('data-role'))candidate.elements.interest.selectedIndex=Number(link.dataset.role);
  if(!isCandidate){
    inquiryPage=page;
    const field=company.elements.role_hiring;
    if(link.dataset.hire)field.value=link.dataset.hire;
    else if(role&&!field.value.trim())field.value=role;
  }
  intake.showModal();intake.scrollTop=0;
  try { window.trMeasure?.(isCandidate?'candidate_form_open':'employer_form_open',page); } catch {}
}
for(let link of document.querySelectorAll('[data-open]')) {
  link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();showInquiry(link);
  });
}
intake.querySelector('.dismiss').addEventListener('click',()=>intake.close());
intake.addEventListener('click',event=>{
  if(event.target!==intake)return;
  let b=intake.getBoundingClientRect();
  if(event.clientX<b.left||event.clientX>b.right||event.clientY<b.top||event.clientY>b.bottom)intake.close();
});
intake.addEventListener('close',()=>opener?.focus({preventScroll:true}));
// Only known internal pages can set the source. Never send raw URL parameters.
const inquiryRoutes=new Map([
  ['hire', ['/hire/']],
  ['placements', ['/placements/']],
  ['about', ['/about/']],
  ['forward-deployed-engineers', ['/hire/forward-deployed-engineers/', 'Forward Deployed Engineer']],
  ['founding-bizops', ['/hire/founding-bizops/', 'Founding BizOps']],
  ['chief-of-staff', ['/hire/chief-of-staff/', 'Chief of Staff']],
  ['implementation-and-solutions', ['/hire/implementation-and-solutions/', 'Implementation & Solutions']],
  ['gtm-and-growth', ['/hire/gtm-and-growth/', 'GTM & Growth']],
  ['software-engineers', ['/hire/software-engineers/', 'Software Engineer']]
]);
function hashDialog(){
  if(intake.open)return;
  const hash=location.hash;
  if(hash==='#candidates'||hash==='#candidate-form'){
    showInquiry(document.querySelector('.pitch [data-open="candidate"]'));
  }else if(hash==='#company-form'||hash.startsWith('#company-form/')){
    const route=inquiryRoutes.get(hash.slice('#company-form/'.length))||['/'];
    showInquiry(document.querySelector('.pitch [data-open="company"]'),...route);
  }
}
hashDialog();
window.addEventListener('hashchange',hashDialog);
// Preserve the firm's existing website lead and email delivery workflow.
async function postJSON(url,payload,ms) {
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),ms);
  try{
    const r=await fetch(url,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload),signal:controller.signal});
    if(!r.ok)throw new Error('Service unavailable');
    return await r.json();
  }finally{clearTimeout(timeout)}
}
for(let form of [candidate,company]){
  form.querySelector('.submit').append(document.getElementById('submit-controls').content.cloneNode(true));
  const status=form.querySelector('.status'),submit=form.querySelector('button[type="submit"]');
  const employer=form===company;
  form.addEventListener('input',event=>{
    event.target.setCustomValidity('');
    if(!employer&&form.elements.background)form.elements.background.setCustomValidity('');
    if(!submit.disabled)status.textContent='';
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(submit.disabled||form.elements._honey.value)return;
    const payload={type:form.dataset.type};
    for(let [key,value] of new FormData(form))payload[key]=value.trim();
    for(let input of form.querySelectorAll('[required]')){
      if(!input.value.trim()){input.setCustomValidity('Please fill in this field.');input.reportValidity();return}
    }
    if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(payload.email)){
      form.elements.email.setCustomValidity('Enter a valid email address.');form.elements.email.reportValidity();return;
    }
    if(payload.linkedin){
      payload.linkedin=payload.linkedin.replace(/^(?!https?:\/\/)/i,'https://');
      if(!/^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[^\s/]+/i.test(payload.linkedin)){
        form.elements.linkedin.setCustomValidity('Use a LinkedIn profile URL, or leave this blank.');
        form.elements.linkedin.reportValidity();return;
      }
    }
    payload._subject=(employer?'[Website] COMPANY inquiry: ':'[Website] Candidate inquiry: ')+payload.name;
    payload._template='table';
    if(!employer&&!payload.linkedin&&!payload.background){
      form.elements.background.setCustomValidity('Add a LinkedIn profile or a short description of your experience.');
      form.elements.background.reportValidity();return;
    }
    submit.disabled=true;submit.textContent='Sending…';status.textContent='';
    const saveLead=data=>postJSON('https://outbound-recruiting.onrender.com/api/public/website-lead',data,12000).catch(()=>null);
    const notify=data=>postJSON('https://formsubmit.co/ajax/32a3c042629056c337a1105cac5b95e6',data,14000).catch(()=>null);
    try{
      let app,notice;
      if(employer){
        payload.inquiry_page=inquiryPage;
        const source=typeof window.recruitingReferral==='function'?window.recruitingReferral():'';
        if(source)payload.referral_source=source;
        const message=[payload.message,'Inquiry page: '+inquiryPage,source&&'Referral: '+source].filter(Boolean).join(' | ');
        app=await saveLead({...payload,message});
        if(!app?.autoReplied)payload._autoresponse='Thanks for reaching out to Technical Recruiters! We got your note about the role and will reply within one business day.';
        notice=await notify(payload);
      }else{
        // The candidate receives one decision email. The form service only notifies our inbox.
        payload.workflow='candidate-match-v1';
        notice=await notify(payload);
        const message=[
          payload.background&&'Experience: '+payload.background,
          payload.locations&&'Work locations: '+payload.locations,
          'US sponsorship: '+(payload.sponsorship||'Unconfirmed'),
          payload.message&&'Preferences: '+payload.message
        ].filter(Boolean).join(' | ');
        app=await saveLead({...payload,message,notificationSent:String(notice?.success)==='true'});
      }
      if(app?.ok!==true&&String(notice?.success)!=='true')throw new Error('Delivery not confirmed');
      // Only record a lead after at least one destination confirms delivery.
      try { window.trMeasure?.(employer?'generate_lead':'candidate_inquiry',employer?inquiryPage:'/'); } catch {}
      form.reset();
      status.textContent=employer?'Thank you. We received your hiring brief.':'Thank you. We received your details and will follow up by email.';
    }catch{
      status.textContent='We couldn’t confirm delivery. Your entries are still here. Try again or visit ';
      const a=document.createElement('a');
      a.href='https://www.linkedin.com/company/ustechnical-recruiters/';
      a.target='_blank';a.rel='noopener';
      a.textContent='Technical Recruiters on LinkedIn';status.append(a,'.');
    }finally{
      submit.disabled=false;submit.textContent='Send inquiry';
      if(intake.open&&!form.hidden)status.scrollIntoView({block:'nearest'});
    }
  });
}
