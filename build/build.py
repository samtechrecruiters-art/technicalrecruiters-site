#!/usr/bin/env python3
"""Static page generator for technicalrecruiters.biz inner pages.
Run: python3 build/build.py  (from the site root). Writes clean-URL folders."""
import json, html, os
from pathlib import Path
from content import ROLES, ABOUT, PLACEMENTS_PAGE, COMPANY_QUESTIONS

SITE = "https://technicalrecruiters.biz"
# Change the relevant date only when the page receives a substantive update.
LAST_MODIFIED = {
    "/": "2026-12-17", "/hire/": "2026-12-17",
    "/placements/": "2026-12-17", "/about/": "2026-12-17",
    **{f"/hire/{r['slug']}/": r["updated"] for r in ROLES}
}
MARKETS = ["San Francisco","New York","Seattle","Los Angeles","Austin"]
PROFILE = ("Technical Recruiters is a founder-led recruiting agency for seed to Series C AI startups. "
           "Most searches are in San Francisco and New York. The hiring company pays the fee. Candidates never pay.")
AGENCY = {"@type":"EmploymentAgency","@id":f"{SITE}/#agency",
          "name":"Technical Recruiters","legalName":"Technical Recruiters LLC","url":f"{SITE}/",
          "areaServed":MARKETS, "description":PROFILE, "logo":f"{SITE}/favicon.svg",
          "contactPoint":{"@type":"ContactPoint","contactType":"Employer inquiries","url":f"{SITE}/#company-form"},
          "sameAs":["https://www.linkedin.com/company/ustechnical-recruiters/"]}

LOGO = '<svg class="mark" viewBox="256 315 494 545" aria-hidden="true"><path fill="currentColor" d="M508 315H750V557H628V436H508Z"/><path fill="#CE6F67" d="M332 436H508V557H256Z"/><path fill="#CE6F67" d="M508 557H628V793L508 860Z"/></svg>'

def esc(s): return html.escape(s, quote=True)

def service(r):
    url = f"{SITE}/hire/{r['slug']}/"
    return {"@type":"Service", "@id":url+"#service", "url":url, "name":r["service"],
            "serviceType":r["service"], "description":r["lede"],
            "areaServed":MARKETS, "provider":{"@id":AGENCY["@id"]}}

def catalog():
    return {"@type":"OfferCatalog","@id":f"{SITE}/hire/#services","name":"Startup recruiting services",
            "itemListElement":[{"@type":"Offer","itemOffered":service(r)} for r in ROLES]}

def head(title, desc, path, schema_blocks, og_type="article"):
    url = f"{SITE}{path}"
    ld = "\n".join(f'<script type="application/ld+json">{json.dumps(b, ensure_ascii=False)}</script>' for b in schema_blocks)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="Technical Recruiters">
<meta property="og:image" content="{SITE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
{ld}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#F7F5F4">
<link rel="preload" href="/assets/tr-3d-v1/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=4">
<link rel="describedby" href="/llms.txt" type="text/plain">
<link rel="stylesheet" href="/assets/tr-3d-v1/measurement.css?v=1">
<script defer src="/assets/tr-3d-v1/referral.js?v=1"></script>
<script defer src="/assets/tr-3d-v1/measurement.js?v=2"></script>
<script>
try {{
  const theme=localStorage.getItem('technical-recruiters.theme');
  if(theme==='light'||theme==='dark')document.documentElement.dataset.theme=theme;
}} catch {{}}
</script>
</head>
<body>
<header>
  <nav class="wrap nav" aria-label="Main">
    <a class="brand" href="/">{LOGO}Technical Recruiters</a>
    <ul>
      <li><a href="/hire/">For companies</a></li>
      <li><a href="/#candidates">Candidates</a></li>
      <li><a href="/placements/">Placements</a></li>
      <li><a href="/about/">About</a></li>
    </ul>
    <a class="btn btn-primary" href="/#company-form">Start a search</a>
  </nav>
</header>
<main id="top">
'''

FOOT = f'''
</main>
<footer>
  <div class="wrap"><span>&copy; <span id="yr">2026</span> Technical Recruiters LLC</span><span><a href="/hire/">For companies</a> &middot; <a href="/#candidate-form">For candidates</a> &middot; <a href="https://www.linkedin.com/company/ustechnical-recruiters/" target="_blank" rel="noopener">LinkedIn</a> &middot; <a href="/privacy/">Privacy &amp; cookies</a></span></div>
</footer>
<script>document.getElementById("yr").textContent=new Date().getFullYear();</script>
</body>
</html>
'''

def crumbs(items):
    ld = {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
        {"@type":"ListItem","position":i+1,"name":n,"item":f"{SITE}{p}"} for i,(n,p) in enumerate(items)]}
    h = '<nav class="crumbs" aria-label="Breadcrumb">' + ' <span aria-hidden="true">/</span> '.join(
        f'<a href="{p}">{esc(n)}</a>' if i < len(items)-1 else f'<span>{esc(n)}</span>' for i,(n,p) in enumerate(items)) + '</nav>'
    return h, ld

def faq_block(faqs):
    ld = {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[
        {"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}
    h = '<div class="faq">' + "".join(f'<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q,a in faqs) + '</div>'
    return h, ld

def prose(sections):
    out = []
    for s in sections:
        if s[0] == "h2": out.append(f'<h2>{esc(s[1])}</h2>')
        elif s[0] == "h3": out.append(f'<h3>{esc(s[1])}</h3>')
        elif s[0] == "p": out.append(f'<p>{s[1]}</p>')
        elif s[0] == "ul": out.append('<ul>' + "".join(f'<li>{x}</li>' for x in s[1]) + '</ul>')
        elif s[0] == "ol": out.append('<ol>' + "".join(f'<li>{x}</li>' for x in s[1]) + '</ol>')
        elif s[0] == "callout": out.append(f'<p class="callout">{s[1]}</p>')
    return "\n".join(out)

def role_side(current):
    items = "".join(f'<li class="{"now" if r["slug"]==current else ""}"><a href="/hire/{r["slug"]}/">{esc(r["nav"])}</a></li>' for r in ROLES)
    return f'''<aside class="side">
  <div class="card">
    <p class="eyebrow">Hiring for this role?</p>
    <h3>Tell us what you need</h3>
    <p>A working title and your first priority for the hire are enough to start.</p>
    <a class="btn btn-primary" href="/#company-form">Share the role</a>
    <p><a class="inline" href="/placements/">See a recent placement</a></p>
  </div>
  <div class="card">
    <p class="eyebrow">Roles we fill</p>
    <ul>{items}</ul>
  </div>
</aside>'''

def write(path, body):
    # Route form clicks through the homepage with a stable, allowlisted page identifier.
    source = path.strip("/").split("/")[-1]
    body = body.replace('href="/#company-form"', f'href="/#company-form/{source}"')
    full = os.path.join(".", path.strip("/"), "index.html") if path != "/" else "index.html"
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, "w").write(body)
    print("wrote", full)

def build_role(r):
    path = f"/hire/{r['slug']}/"
    c_html, c_ld = crumbs([("Home","/"),("Hire",f"/hire/"),(r["nav"],path)])
    f_html, f_ld = faq_block(r["faq"])
    question, answer = r["decision"]
    prompt, evidence = r["interview"]
    related, label = r["related"]
    service_ld = {"@context":"https://schema.org", **service(r), "provider":AGENCY}
    article_ld = {"@context":"https://schema.org","@type":"Article","headline":r["h1_plain"],
        "description":r["desc"],"datePublished":"2026-10-06","dateModified":r["updated"],
        "author":{"@id":AGENCY["@id"]}, "publisher":{"@id":AGENCY["@id"]},
        "about":{"@id":service_ld["@id"]}, "url":f"{SITE}{path}",
        "mainEntityOfPage":f"{SITE}{path}"}
    body = head(r["title"], r["desc"], path, [article_ld, service_ld, f_ld, c_ld])
    body += f'''
<div class="wrap page-hero">
  {c_html}
  <p class="eyebrow">{esc(r["eyebrow"])}</p>
  <h1>{r["h1"]}</h1>
  <p class="lede">{r["lede"]}</p>
  <div class="ctas" style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn-primary" href="/#company-form">Tell us about the role</a></div>
</div>
<section style="padding-top:0"><div class="wrap article">
  <article class="prose">
    <h2 id="role-fit">{esc(question)}</h2>
    <p>{esc(answer)}</p>
    <p><a class="inline" href="/hire/{related}/">{esc(label)}</a></p>
    <section class="screening" aria-labelledby="interview-question">
      <h3 id="interview-question">A question to ask in the first interview</h3>
      <blockquote>“{esc(prompt)}”</blockquote>
      <p>{esc(evidence)}</p>
    </section>
    {prose(r["body"])}
    <h2>Common questions</h2>
    {f_html}
    <p style="margin-top:24px;font-size:14px">By <a class="inline" href="/about/">Technical Recruiters</a>. Updated <time datetime="{r['updated']}">{r['updated']}</time>.</p>
  </article>
  {role_side(r["slug"])}
</div></section>
<section style="padding-top:0"><div class="wrap"><div class="cta-band">
  <div><h2>Ready to start a search?</h2><p>Share the role and what you need the person to deliver. We’ll follow up by email to discuss the search.</p></div>
  <a class="btn" href="/#company-form">Tell us about the role</a>
</div></div></section>
''' + FOOT
    write(path, body)

def build_hire_index():
    path = "/hire/"
    c_html, c_ld = crumbs([("Home","/"),("Hire",path)])
    cards = "".join(f'''<a class="path" href="/hire/{r["slug"]}/" style="text-decoration:none">
      <p class="eyebrow">{esc(r["eyebrow"])}</p><h3>{esc(r["nav"])}</h3><p style="color:var(--muted)">{esc(r["card"])}</p>
      <span class="inline" style="color:var(--accent);font-weight:600">Read the hiring guide</span></a>''' for r in ROLES)
    f_html, f_ld = faq_block(COMPANY_QUESTIONS)
    ld = {"@context":"https://schema.org","@type":"CollectionPage",
          "publisher":AGENCY,"mainEntity":catalog(),"name":"Hire with Technical Recruiters","url":f"{SITE}{path}",
          "hasPart":[{"@type":"WebPage","name":r["nav"],"url":f"{SITE}/hire/{r['slug']}/"} for r in ROLES]}
    body = head("Recruiting Services for AI Startups | Technical Recruiters",
                "Find a recruiting partner for your AI startup in San Francisco or New York. Explore six hiring guides and start an engineering, operations or GTM search.", path, [ld, f_ld, c_ld], "website")
    body += f'''
<div class="wrap page-hero">{c_html}<p class="eyebrow">For companies</p><h1>Recruiting services for <em>AI startups.</em></h1>
<p class="lede">Technical Recruiters helps seed to Series C AI startups hire engineers, deployment specialists, business operators and early sales teams. We work primarily with founders and hiring managers in San Francisco and New York.</p>
<div style="display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn-primary" href="/#company-form">Start a search</a><a class="btn btn-ghost" href="/placements/">See a placement</a></div></div>
<section style="padding-top:0"><div class="wrap">
  <div class="sec-head"><h2>How a search works</h2></div>
  <div class="steps">
    <div class="step"><h3>Define the job</h3><p>In a 30-minute conversation, we agree on what success looks like in the first 90 days, which experience is essential and where there’s flexibility.</p></div>
    <div class="step"><h3>Meet the candidates</h3><p>We reach out to people with relevant experience and ask them to walk us through similar work. We check location, timing and compensation before making introductions.</p></div>
    <div class="step"><h3>Review a shortlist</h3><p>You get our assessment of each person’s strengths and the questions worth asking in an interview. Your team makes the hiring decision. The company pays our fee.</p></div>
  </div>
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="sec-head"><h2>Hiring guides by role</h2><p class="lede">Use these guides to decide who to hire, what to look for and which questions to ask.</p></div>
  <div class="grid3" id="services">{cards}</div>
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="sec-head"><h2 id="compare-roles">Which role should you hire first?</h2>
    <p>Start with the work your team keeps postponing. The examples below can help you choose a job title and write a brief.</p>
  </div>
  <dl class="role-choices">
    <div><dt>Customers have signed, but the product isn’t live.</dt>
      <dd>Hire a <a class="inline" href="/hire/forward-deployed-engineers/">forward deployed engineer</a> if each launch needs new production code. Choose an <a class="inline" href="/hire/implementation-and-solutions/">implementation lead</a> if the software works and the delay is in coordination, training or approvals.</dd></div>
    <div><dt>The founder is still running every planning meeting.</dt>
      <dd>A <a class="inline" href="/hire/chief-of-staff/">Chief of Staff</a> can drive decisions across teams on the founder’s behalf. A <a class="inline" href="/hire/founding-bizops/">founding BizOps lead</a> can own a recurring business process such as forecasting or capacity planning.</dd></div>
    <div><dt>The first customers are asking for different things.</dt>
      <dd>A <a class="inline" href="/hire/software-engineers/">founding engineer</a> can identify a shared need and build it into the core product. A <a class="inline" href="/hire/forward-deployed-engineers/">forward deployed engineer</a> can adapt the product to each customer’s environment.</dd></div>
    <div><dt>Sales depend on the founder.</dt>
      <dd>Choose a <a class="inline" href="/hire/gtm-and-growth/">founding account executive</a> to take qualified deals through close. If buyers stall on technical validation, a <a class="inline" href="/hire/implementation-and-solutions/">solutions engineer</a> can run evaluations alongside the founder.</dd></div>
  </dl>
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="sec-head"><h2>Hiring in San Francisco and New York</h2>
    <p>Most of our searches are in the Bay Area and New York City. A role based in downtown San Francisco with three days in the office draws a different group of candidates from one that requires daily travel to the South Bay. In New York, regular trips to customer sites can matter as much as the commute to your office.</p>
    <p>Share your office location, in-person schedule, travel expectations and whether you’ll consider relocation. We’ll use those details when we speak with candidates.</p>
  </div>
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="sec-head"><h2>Questions from hiring teams</h2></div>
  {f_html}
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="cta-band"><div><h2>Who do you need to hire?</h2><p>Send a working title and the first problem you want this person to solve.</p></div><a class="btn" href="/#company-form">Share a role</a></div>
</div></section>
''' + FOOT
    write(path, body)

def build_about():
    path = "/about/"
    c_html, c_ld = crumbs([("Home","/"),("About",path)])
    org = {"@context":"https://schema.org","@type":"AboutPage","name":ABOUT["title"],
           "url":f"{SITE}{path}","mainEntity":AGENCY}
    body = head(ABOUT["title"], ABOUT["desc"], path, [org, c_ld], "website")
    body += f'''
<div class="wrap page-hero">{c_html}<p class="eyebrow">About</p><h1>{ABOUT["h1"]}</h1><p class="lede">{ABOUT["lede"]}</p></div>
<section style="padding-top:0"><div class="wrap article">
  <article class="prose">
    {prose(ABOUT["intro"])}
    {prose(ABOUT["body"])}
  </article>
  <aside class="side"><div class="card"><p class="eyebrow">Work with us</p><h3>Companies</h3><p>Tell us who you’re hiring and what they’ll work on.</p><a class="btn btn-primary" href="/#company-form">Share the role</a><h3 style="margin-top:8px">Candidates</h3><p>Share your background and we’ll follow up by email. Candidates never pay.</p><a class="btn btn-ghost" href="/#candidate-form">Share your background</a></div>
  <div class="card"><a class="inline" href="https://www.linkedin.com/company/ustechnical-recruiters/" target="_blank" rel="noopener">Technical Recruiters on LinkedIn</a></div></aside>
</div></section>
''' + FOOT
    write(path, body)

def time_html(p):
    return '<p class="time">'+esc(p["time"])+'</p>' if p.get("time") else ""

def build_placements():
    path = "/placements/"
    c_html, c_ld = crumbs([("Home","/"),("Placements",path)])
    data = json.load(open("placements.json"))
    stats = data["stats"]; items = data["placements"]
    stat_html = "".join(f'<div><b>{esc(str(s["value"]))}</b><span>{esc(s["label"])}</span></div>' for s in stats)
    cards = "".join(f'''<div class="placement"><div class="meta">{"".join("<span>"+esc(x)+"</span>" for x in [p.get("company",""),p["stage"],p.get("city",""),p.get("closed","")] if x)}</div>
      <h3>{esc(p["role"])}</h3><p>{esc(p["summary"])}</p>{time_html(p)}</div>''' for p in items)
    ld = {"@context":"https://schema.org","@type":"WebPage","name":"Placements","publisher":AGENCY,"url":f"{SITE}{path}","description":PLACEMENTS_PAGE["desc"]}
    body = head(PLACEMENTS_PAGE["title"], PLACEMENTS_PAGE["desc"], path, [ld, c_ld], "website")
    body += f'''
<div class="wrap page-hero">{c_html}<p class="eyebrow">Placements</p><h1>{PLACEMENTS_PAGE["h1"]}</h1><p class="lede">{PLACEMENTS_PAGE["lede"]}</p></div>
<section style="padding-top:0"><div class="wrap" style="display:grid;gap:40px">
  <div class="stat-row">{stat_html}</div>
  <figure class="proof" style="margin:0"><div class="stat">24<small>Days to offer letter</small></div><div><blockquote>"Helped us hire strong talent with a few submissions and we ended up sending an offer letter in 24 days."</blockquote><cite>Hiring team, Series B YC-backed startup</cite></div></figure>
  <div><div class="sec-head"><p class="eyebrow">Search details</p><h2>Recent placement</h2><p class="lede">Candidate names are never published. Company names appear only with the client's permission.</p></div>
  <div class="placements">{cards}</div></div>
  <div class="cta-band"><div><h2>Planning your next hire?</h2><p>Share what you need and we’ll let you know whether we can help.</p></div><a class="btn" href="/#company-form">Tell us about the role</a></div>
</div></section>
''' + FOOT
    write(path, body)

def build_sitemap():
    urls = ["/", "/hire/", "/placements/", "/about/"] + [f"/hire/{r['slug']}/" for r in ROLES]
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    for u in urls:
        xml += f'  <url><loc>{SITE}{u}</loc><lastmod>{LAST_MODIFIED[u]}</lastmod></url>\n'
    xml += '</urlset>\n'
    open("sitemap.xml","w").write(xml); print("wrote sitemap.xml", len(urls), "urls")

def build_privacy():
    path = '/privacy/'
    body = head('Privacy and cookies | Technical Recruiters', 'How we handle inquiries, site preferences and optional Google Analytics cookies.', path, [], 'website')
    body += '''
<section><div class="wrap"><article class="prose">
  <p class="eyebrow">Technical Recruiters LLC</p>
  <h1>Privacy and cookies</h1>
  <p>We use the information you share to respond to your inquiry. You can use this website and both forms with analytics off.</p>
  <div id="analytics-settings" class="callout">
    <h3>Optional Google Analytics cookies</h3>
    <p role="status" aria-live="polite">Analytics is off until you allow it. You can change your choice here at any time.</p>
    <noscript>JavaScript is disabled. Analytics is off.</noscript>
  </div>
  <h2>When you get in touch</h2>
  <p>If you are hiring, we use your contact details, company and role description to discuss the search. We include the page where you opened the form and, when available, the referring AI service. If you are looking for work, we use the profile, experience and preferences you provide to assess potential matches and follow up with you.</p>
  <p>Our recruiting application and FormSubmit process inquiries for delivery and follow-up. Your contact details and written answers are kept separate from our website analytics.</p>
  <h2>What this browser remembers</h2>
  <p>We use browser storage to remember your display preferences and your analytics choice. We remember the analytics choice for up to 180 days. If a referral comes from ChatGPT, Claude or Grok, the site can remember the service name in the same tab for up to 30 minutes. It does not receive your conversation from those services.</p>
  <h2>How we measure site usage</h2>
  <p>If you allow analytics, Google Analytics uses first-party cookies to help us understand visits, traffic sources, device types, pages viewed, recruiting button clicks and completed inquiries. Google processes browser and device information, including connections to its servers. We use aggregate reports to improve the site. We disable advertising personalization and do not send form answers to Google Analytics.</p>
  <p>Use the controls above to stop future analytics collection in this browser. Declining clears the Google Analytics cookies set by this site. You can also clear site data in your browser. Learn <a class="inline" href="https://policies.google.com/technologies/partner-sites">how Google uses data from sites that use its services</a>.</p>
  <h2>Questions about your information</h2>
  <p>For questions or requests about your information, reply to our email or contact <a class="inline" href="https://www.linkedin.com/company/ustechnical-recruiters/">Technical Recruiters on LinkedIn</a>.</p>
</article></div></section>
''' + FOOT
    write(path, body)

def build_directory():
    # Canonical, human-readable pages stay the single source of detailed answers.
    lines = ["# Technical Recruiters", "", "> "+PROFILE, "",
             "## For employers", "",
             f"- [Technical Recruiters]({SITE}/) Recruiting specialties, approach and common questions.",
             f"- [Start a search]({SITE}/hire/) Compare roles and share the first project you need someone to own.",
             f"- [Placement example]({SITE}/placements/) One Series B client sent an offer letter 24 days after introductions.",
             f"- [About the firm]({SITE}/about/) Our process, specialties and locations.",
             "", "## Hiring guides", ""]
    for r in ROLES:
        lines.append(f"- [{r['category']}]({SITE}/hire/{r['slug']}/) {r['decision'][0]}")
    lines.extend(["","## Contact","",
                  f"- [Employer inquiry]({SITE}/#company-form) Share the role, company and hiring priorities.",
                  f"- [Candidate inquiry]({SITE}/#candidate-form) Share your background. The hiring guides cover recruiting services."])
    Path("llms.txt").write_text("\n".join(lines)+"\n", encoding="utf-8")

if __name__ == "__main__":
    for r in ROLES: build_role(r)
    build_hire_index(); build_about(); build_placements(); build_privacy(); build_sitemap(); build_directory()
