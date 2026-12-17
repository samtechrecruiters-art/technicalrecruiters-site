#!/usr/bin/env python3
"""Static page generator for technicalrecruiters.biz inner pages.
Run: python3 build/build.py  (from the site root). Writes clean-URL folders."""
import json, html, os
from content import ROLES, ABOUT, PLACEMENTS_PAGE

SITE = "https://technicalrecruiters.biz"
# Change the relevant date only when the page receives a substantive update.
LAST_MODIFIED = {
    "/": "2026-12-17", "/hire/": "2026-12-17",
    "/placements/": "2026-12-17", "/about/": "2026-12-17",
    **{f"/hire/{r['slug']}/": r["updated"] for r in ROLES}
}
AGENCY = {"@type":"EmploymentAgency","@id":f"{SITE}/#agency",
          "name":"Technical Recruiters","legalName":"Technical Recruiters LLC","url":f"{SITE}/",
          "sameAs":["https://www.linkedin.com/company/ustechnical-recruiters/"]}

LOGO = '<svg class="mark" viewBox="256 315 494 545" aria-hidden="true"><path fill="currentColor" d="M508 315H750V557H628V436H508Z"/><path fill="#CE6F67" d="M332 436H508V557H256Z"/><path fill="#CE6F67" d="M508 557H628V793L508 860Z"/></svg>'

def esc(s): return html.escape(s, quote=True)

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
<link rel="stylesheet" href="/styles.css?v=3">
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
  <div class="wrap"><span>&copy; <span id="yr">2026</span> Technical Recruiters LLC</span><span><a href="/hire/">For companies</a> &middot; <a href="/#candidate-form">For candidates</a> &middot; <a href="https://www.linkedin.com/company/ustechnical-recruiters/" target="_blank" rel="noopener">LinkedIn</a></span></div>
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
    article_ld = {"@context":"https://schema.org","@type":"Article","headline":r["h1_plain"],
        "description":r["desc"],"datePublished":"2026-10-06","dateModified":r["updated"],
        "author":AGENCY, "publisher":AGENCY,
        "mainEntityOfPage":f"{SITE}{path}"}
    service_ld = {"@context":"https://schema.org","@type":"Service","serviceType":r["service"],
        "provider":AGENCY,
        "areaServed":["San Francisco","New York","Seattle","Los Angeles","Austin"],"url":f"{SITE}{path}"}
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
    ld = {"@context":"https://schema.org","@type":"CollectionPage","name":"Hire with Technical Recruiters","url":f"{SITE}{path}",
          "hasPart":[{"@type":"WebPage","name":r["nav"],"url":f"{SITE}/hire/{r['slug']}/"} for r in ROLES]}
    body = head("Recruiting Services for AI Startups | Technical Recruiters",
                "Find a recruiting partner for your AI startup in San Francisco or New York. Explore six hiring guides and start an engineering, operations or GTM search.", path, [ld, c_ld], "website")
    body += f'''
<div class="wrap page-hero">{c_html}<p class="eyebrow">For companies</p><h1>Recruiting services for <em>AI startups.</em></h1>
<p class="lede">Hiring your first engineer, taking a product into production with customers or building a sales team? We help founders and hiring teams at seed to Series C startups find people who have done that work before.</p>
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
  <div class="grid3">{cards}</div>
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="sec-head"><h2>Hiring in San Francisco and New York</h2>
    <p>Most of our searches are in the Bay Area and New York City. A role based in downtown San Francisco with three days in the office draws a different group of candidates from one that requires daily travel to the South Bay. In New York, regular trips to customer sites can matter as much as the commute to your office.</p>
    <p>Share your office location, in-person schedule, travel expectations and whether you’ll consider relocation. We’ll use those details when we speak with candidates.</p>
  </div>
  <div class="cta-band"><div><h2>Who do you need to hire?</h2><p>Send a working title and the first problem you want this person to solve.</p></div><a class="btn" href="/#company-form">Share a role</a></div>
</div></section>
''' + FOOT
    write(path, body)

def build_about():
    path = "/about/"
    c_html, c_ld = crumbs([("Home","/"),("About",path)])
    org = {"@context":"https://schema.org", **AGENCY}
    body = head(ABOUT["title"], ABOUT["desc"], path, [org, c_ld], "website")
    body += f'''
<div class="wrap page-hero">{c_html}<p class="eyebrow">About</p><h1>{ABOUT["h1"]}</h1><p class="lede">{ABOUT["lede"]}</p></div>
<section style="padding-top:0"><div class="wrap article">
  <article class="prose">
    {prose(ABOUT["intro"])}
    {prose(ABOUT["body"])}
  </article>
  <aside class="side"><div class="card"><p class="eyebrow">Work with us</p><h3>Companies</h3><p>Tell us who you’re hiring and what they’ll work on.</p><a class="btn btn-primary" href="/#company-form">Share the role</a><h3 style="margin-top:8px">Candidates</h3><p>Share your background and we will reply if there is a fit. Always free.</p><a class="btn btn-ghost" href="/#candidate-form">Share your background</a></div>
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
    ld = {"@context":"https://schema.org","@type":"WebPage","name":"Placements","url":f"{SITE}{path}","description":PLACEMENTS_PAGE["desc"]}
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

if __name__ == "__main__":
    for r in ROLES: build_role(r)
    build_hire_index(); build_about(); build_placements(); build_sitemap()
