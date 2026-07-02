# GEO Audit Report — WebStarts (webstarts.in)

**Audit Date:** July 2, 2026  
**Audited Domain:** https://webstarts.in/  
**Business Type:** Web & Mobile Development Agency (India)  
**Auditor:** GEO Analysis Suite v1.0  

---

## Executive Summary

| Metric | Value |
|--------|-------|
| **Overall GEO Score** | **24 / 100** |
| **Rating** | **Critical — Not GEO-Ready** |
| **AI Citation Readiness** | Poor |
| **Brand Disambiguation Risk** | Very High |
| **Primary Blocker** | Near-zero structured data + severe brand collision with WebStarts.com (US website builder, est. 2007) |

WebStarts (webstarts.in) is a young Indore-based development agency with a functional Next.js site, one strong real testimonial (ADIPELLI / Vamsi Krishna Adepelli), and a portfolio anchored by the Adipelli ecosystem. However, the site is **not optimized for generative engine visibility**. AI systems cannot reliably identify, trust, or cite this brand because:

1. The name **"WebStarts"** overwhelmingly resolves to **webstarts.com** (a US drag-and-drop website builder with $12.9M revenue and 38K+ monthly visits).
2. The site has **zero JSON-LD schema**, **no robots.txt**, **no sitemap.xml**, and **no llms.txt**.
3. **Template artifacts** (Drexterdigi, "aplio bank", 0% stats, accounting SaaS pricing bullets) actively undermine E-E-A-T and trust signals that AI models weight heavily.

Without urgent remediation, WebStarts.in will remain invisible in ChatGPT, Perplexity, Google AI Overviews, and Gemini responses for agency-related queries — even in the Indian market.

---

## Score Breakdown

| Category | Weight | Score | Weighted |
|----------|--------|-------|----------|
| AI Citability | 25% | 31 | 7.75 |
| Brand Authority | 20% | 14 | 2.80 |
| Content E-E-A-T | 20% | 27 | 5.40 |
| Technical GEO | 15% | 36 | 5.40 |
| Schema & Structured Data | 10% | 7 | 0.70 |
| Platform Optimization | 10% | 24 | 2.40 |
| **Composite GEO Score** | **100%** | — | **24.45 → 24** |

### Score Interpretation

| Range | Rating |
|-------|--------|
| 90–100 | Excellent — AI citation ready |
| 75–89 | Good — minor gaps |
| 60–74 | Fair — meaningful work needed |
| 45–59 | Needs Work — significant gaps |
| **0–44** | **Critical — fundamental rebuild required** |

---

## Pros (Strengths)

### 1. Server-Side Rendered Content (Next.js)
The site uses Next.js with SSR/SSG. Raw HTML curl confirms key content (ADIPELLI testimonial, contact email, service headings) is present without JavaScript execution — critical for AI crawlers that do not render JS.

**Evidence:** `x-nextjs-cache: HIT`, homepage HTML ~340KB with embedded text content.

### 2. Real Client Testimonial with Named Attribution
The ADIPELLI testimonial from **Vamsi Krishna Adepelli, Founder** is specific, credible, and quotable. This is the single strongest GEO asset on the site.

> "Working with WebStarts was a smooth and transparent experience. From design clarity to technical execution, everything was handled professionally."

### 3. Dedicated Service Pages with Clean URL Structure
Six service pages exist at logical paths:
- `/services/web-mobile-app-development`
- `/services/shopify-ecommerce-solutions`
- `/services/ui-ux-design`
- `/services/backend-api-development`
- `/services/automation-ai-solutions`
- `/services/maintenance-support`

Each page has an H2 service title, capability bullets, and tech stack mentions (React, Next.js, MongoDB, etc.).

### 4. Portfolio with Real Case Study (Adipelli)
`/portfolio/webstarts-website` documents the Adipelli multi-platform ecosystem (2 mobile apps, 2 web portals, 1 website). This is substantive, unique content AI could cite — if properly structured and disambiguated.

### 5. Contact Transparency
Phone (+91 8305369467), email (teamwebstarts@gmail.com), WhatsApp link, and Instagram (@webstarts.in) are visible — supporting local trust signals.

### 6. Legal Pages Present
`/privacy` and `/terms` exist with agency-appropriate content (not 404).

### 7. Founder LinkedIn Activity
Founder Aarti Jethaniya maintains an active LinkedIn presence with "building in public" content, GDG/WTM community involvement, and explicit webstarts.in attribution.

### 8. HTTPS Enabled
Site serves over HTTPS with valid 200 responses on all tested pages.

---

## Cons (Weaknesses)

### 1. Catastrophic Brand Name Collision
"WebStarts" returns **webstarts.com** (US website builder) in every major AI training corpus, Wikipedia search, comparison sites, and YouTube. webstarts.in is effectively a **different entity sharing a homonym** with a 19-year-old US company.

### 2. Zero Structured Data
No JSON-LD detected on any analyzed page. AI systems lack machine-readable entity signals for Organization, Service, Review, or CreativeWork.

### 3. Missing Core Technical GEO Files
- `/robots.txt` → **404** (returns HTML 404 page with `noindex` meta)
- `/sitemap.xml` → **404**
- `/llms.txt` → **404**

### 4. Template Artifacts Destroy Credibility
Multiple pages contain leftover template content:
- Portfolio header: *"The world's best companies trust **Drexterdigi**"*
- Stats section: *"**0%** Trusted by companies"*, *"**0M** People of **aplio bank**"*
- Pricing cards: Accounting features (*"Track income & expenses"*, *"Connect your bank"*) on web development pricing
- Experience claim: *"More than **10 years** experience"* vs. founder started Nov 2025 and site states *"4–5 years experience"*

### 5. Weak, Non-Unique Meta Descriptions
Every page shares the same title pattern and a 6-word description: *"WebStarts is software development company."* — grammatically incorrect, non-descriptive, non-citable.

### 6. No Open Graph or Canonical Tags
Homepage analysis confirms: `canonical: MISSING`, `og: {}` (empty). Social and AI preview systems cannot reliably attribute or summarize pages.

### 7. Thin, Non-Citable Content
Service pages average ~300 words of generic marketing copy with no statistics, pricing rationale, process timelines, or answer-first definition blocks. AI cannot extract quotable passages.

### 8. Minimal Off-Site Brand Footprint
- LinkedIn: 35 followers
- No YouTube channel for webstarts.in
- No Reddit mentions
- No Wikipedia/Wikidata entity
- No GitHub organization
- No news coverage
- No Quora presence

### 9. Multiple H1 Tags on Homepage
Four H1 elements detected — dilutes topical focus for both traditional SEO and AI extraction.

### 10. No Security Headers
No `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, or `Referrer-Policy` headers detected.

### 11. Slow Initial TTFB
Homepage cold TTFB: **3.01 seconds** (target: <800ms). Inner pages: ~1.4s.

---

## Priority Issues

### Critical (Fix Immediately)

| # | Issue | Evidence | Fix | Expected Impact |
|---|-------|----------|-----|-----------------|
| C1 | **Brand disambiguation failure** | Wikipedia/GitHub/YouTube all resolve to webstarts.com | Rebrand to unique name (e.g., "WebStarts India", "WebStarts Studio") OR consistently use "webstarts.in" as canonical entity name in all schema, llms.txt, and content. Add `alternateName` in schema distinguishing from US WebStarts. | +15–25 brand authority |
| C2 | **No robots.txt** | `curl https://webstarts.in/robots.txt` → 404 HTML page | Create static `robots.txt` allowing all crawlers including GPTBot, ClaudeBot, PerplexityBot, Google-Extended. Reference sitemap. | +10 technical |
| C3 | **No XML sitemap** | `/sitemap.xml` → 404 | Generate sitemap with all 15+ indexable URLs, submit to Google Search Console. | +8 technical |
| C4 | **Zero JSON-LD schema** | `json_ld_count: 0` on homepage | Implement Organization, LocalBusiness, Service, and Review schema (see Appendix). | +20 schema, +10 citability |
| C5 | **Template artifacts on live site** | "Drexterdigi", "aplio bank", 0% stats, accounting pricing bullets | Remove ALL template placeholder content immediately. Replace with real metrics or remove stats section entirely. | +15 E-E-A-T |

### High Priority

| # | Issue | Evidence | Fix | Expected Impact |
|---|-------|----------|-----|-----------------|
| H1 | **No llms.txt** | `/llms.txt` → 404 | Create llms.txt with entity description, services, contact, preferred citation format. | +8 platform |
| H2 | **Weak meta descriptions** | All pages: "WebStarts is software development company." | Write unique 150–160 char descriptions per page with location, services, and differentiator. | +6 citability |
| H3 | **No Open Graph tags** | `og: {}` empty | Add og:title, og:description, og:image, og:url per page. | +5 platform |
| H4 | **No canonical URLs** | `canonical: MISSING` | Add `<link rel="canonical">` on every page. | +4 technical |
| H5 | **Experience claim inconsistency** | "10 years" vs "4–5 years" vs founded Nov 2025 | Align all claims to factual timeline. State "Founded 2025" and "team combined 15+ years experience" if accurate. | +8 E-E-A-T |
| H6 | **Adipelli case study tech stack wrong** | Lists HTML/CSS/JS/Google Cloud only | Update to actual stack: React Native, Expo, Next.js, Node.js, MongoDB, GCP. | +5 E-E-A-T |
| H7 | **No security headers** | curl -I shows none | Add HSTS, X-Frame-Options, X-Content-Type-Options via nginx config. | +3 technical |

### Medium Priority

| # | Issue | Evidence | Fix |
|---|-------|----------|-----|
| M1 | Multiple H1s on homepage | 4 H1 tags detected | Restructure to single H1; demote others to H2. |
| M2 | Slow TTFB (3s) | curl timing | Enable CDN, optimize Next.js bundle, review server location. |
| M3 | Thin About page | ~100 words, no team bios | Add founder bio, team credentials, office location (Indore), founding story. |
| M4 | Generic pricing on service pages | Same ₹15K/₹25K/₹45K accounting features on all services | Replace with project-based pricing ranges or remove until real. |
| M5 | Suspect testimonials | PixelWave, CodeCraft, PassX — no verifiable companies | Keep only verified testimonials (ADIPELLI). Add LinkedIn links. |
| M6 | Top banner placeholder text | "Until recently, the prevailing view assumed" | Replace with real value proposition or remove. |

### Low Priority

| # | Issue | Evidence | Fix |
|---|-------|----------|-----|
| L1 | No blog/thought leadership | No `/blog` route | Launch blog with GEO-optimized answer blocks on React Native, Shopify, AI automation topics. |
| L2 | No FAQ schema | No FAQ content | Add FAQ section to service pages with FAQPage schema. |
| L3 | Portfolio page timeout | `/portfolio/find` fetch timed out | Investigate page performance; ensure all portfolio pages load <3s. |
| L4 | Double-slash portfolio link | Nav href `//portfolio/webstarts-website` | Fix to `/portfolio/webstarts-website`. |

---

## Category Deep Dives

### A. AI Citability — Score: 31/100

#### Answer Block Quality: 22/100
No page opens sections with definition patterns ("X is..."). Content is marketing-narrative driven. The Adipelli case study paragraph is the best candidate but repeats identically three times without adding facts.

**Quotable passage (strong):**
> Adipelli is a full-scale digital ecosystem developed to support a multi-vendor food and delivery platform. The solution is designed for scalability, performance, and seamless coordination across users, sellers, and administrators.

**Weak passage (not citable):**
> We design and develop custom websites and web apps that transform offline businesses into powerful online experiences helping you reach more customers, boost credibility and grow faster in the ever-evolving digital landscape.

#### Passage Self-Containment: 35/100
Service bullet points are self-contained but lack specificity. Pricing sections reference accounting software features unrelated to web development — AI systems will discard these as incoherent.

#### Statistical Density: 8/100
Zero real statistics. Placeholder "0%" and "0M" actively signal low quality to AI ranking systems.

#### Uniqueness: 45/100
Adipelli portfolio content is unique. Everything else is interchangeable agency boilerplate.

#### Agency-Specific Citability Gaps
- No "WebStarts is a [type] agency based in [city] that [specific services]" answer block
- No project count, client count, or delivery timeline data
- No technology comparison content
- No industry vertical specialization stated

#### Citability Rewrite Suggestions

**Homepage hero (current → proposed):**

*Current:*
> We design and develop custom websites and web apps that transform offline businesses into powerful online experiences...

*Proposed (GEO-optimized, 142 words):*
> WebStarts (webstarts.in) is a web and mobile app development agency based in Indore, India, founded in 2025. The agency builds custom websites, React Native mobile applications, Shopify e-commerce stores, and backend APIs for startups and small businesses across India. WebStarts specializes in the React/Next.js and MongoDB technology stack, with demonstrated delivery of multi-platform products including the Adipelli food delivery ecosystem (2 mobile apps, 2 admin portals, 1 consumer website). Typical project timelines range from 4–12 weeks for MVPs to 3–6 months for full-scale platforms. Contact: +91 8305369467 or teamwebstarts@gmail.com.

**Web & Mobile App service page (proposed opening):**
> Web & mobile app development at WebStarts covers custom website builds using Next.js, cross-platform mobile apps using React Native and Expo, and headless CMS implementations. Projects include performance optimization (target: Lighthouse score 90+), responsive design for all screen sizes, and cloud deployment on Google Cloud Platform with CI/CD pipelines. The team has delivered production apps serving real-time inventory, order management, and multi-role user authentication.

---

### B. Brand Authority — Score: 14/100

#### Platform Breakdown

| Platform | Score | Status | Evidence |
|----------|-------|--------|----------|
| YouTube | 8/100 | ❌ Absent | No channel for webstarts.in. youtube.com/user/webstarts belongs to US webstarts.com |
| Reddit | 0/100 | ❌ Absent | `site:reddit.com WebStarts webstarts` → 0 results |
| Wikipedia | 0/100 | ❌ Absent | API search for "WebStarts" returns Java Web Start, not agency |
| Wikidata | 0/100 | ❌ Absent | No entity found |
| LinkedIn | 42/100 | ⚠️ Minimal | Company page exists, 35 followers, 4 employees, founder active |
| Quora | 3/100 | ❌ Absent | No mentions found |
| GitHub | 5/100 | ❌ Absent | No org; github results show unrelated webstarts.com user sites |
| Hacker News | 0/100 | ❌ Absent | No mentions of webstarts.in |
| News/Press | 5/100 | ❌ Absent | No news articles found |
| Instagram | 28/100 | ⚠️ Exists | instagram.com/webstarts.in linked from footer |

**Weighted Brand Authority Composite: 14/100**

#### Brand Collision Analysis

| Entity | Domain | Founded | HQ | Industry | AI Visibility |
|--------|--------|---------|-----|----------|---------------|
| **WebStarts (US)** | webstarts.com | 2007 | Arizona, USA | Website builder SaaS | Very High |
| **WebStarts (India)** | webstarts.in | 2025 | Indore, India | Dev agency | Near Zero |

AI systems will conflate these entities unless webstarts.in establishes a distinct knowledge graph identity via schema `alternateName`, consistent "WebStarts India" branding, and third-party mentions on LinkedIn/Reddit/YouTube using the disambiguated name.

#### Wikipedia API Results
```
Search "WebStarts": Java Web Start, World Wide Web, Website (no agency match)
Search "webstarts.in": Java Web Start, Patti Austin (no match)
Wikidata: No entities found
```

---

### C. Technical GEO — Score: 36/100

#### Crawlability: 15/40
| Check | Status | Detail |
|-------|--------|--------|
| robots.txt | ❌ FAIL | Returns 404 HTML page with `noindex` meta tag |
| AI crawler directives | ❌ N/A | No robots.txt to configure |
| XML sitemap | ❌ FAIL | 404 Not Found |
| Sitemap in robots.txt | ❌ N/A | — |
| Crawl depth | ✅ PASS | All key pages ≤2 clicks from homepage |

**AI Crawler Access Status (default = allowed when no robots.txt):**

| Crawler | User-Agent | Status | Notes |
|---------|------------|--------|-------|
| GPTBot | GPTBot | ⚠️ Allowed (default) | No explicit directive |
| ClaudeBot | ClaudeBot | ⚠️ Allowed (default) | No explicit directive |
| PerplexityBot | PerplexityBot | ⚠️ Allowed (default) | No explicit directive |
| Google-Extended | Google-Extended | ⚠️ Allowed (default) | No explicit directive |
| Googlebot | Googlebot | ⚠️ Allowed (default) | No explicit directive |
| Bingbot | bingbot | ⚠️ Allowed (default) | No explicit directive |
| CCBot | CCBot | ⚠️ Allowed (default) | No explicit directive |

*Note: While crawlers are technically allowed by default, the missing robots.txt and sitemap severely limits efficient discovery.*

#### Indexability: 20/25
| Check | Status |
|-------|--------|
| HTTPS | ✅ Pass |
| No erroneous noindex on key pages | ✅ Pass (homepage robots meta: none) |
| Canonical tags | ❌ Missing on all pages |
| Mobile viewport | ✅ `width=device-width, initial-scale=1` |

#### SSR (Server-Side Rendering): 18/20
| Check | Status |
|-------|--------|
| Main content in raw HTML | ✅ Pass |
| Testimonials in HTML | ✅ ADIPELLI, Vamsi Krishna present |
| Contact info in HTML | ✅ teamwebstarts@gmail.com present |
| Framework | Next.js (SSR/SSG with cache) |

#### Performance: 8/20
| Metric | Value | Target | Status |
|--------|-------|--------|--------|
| Homepage TTFB (cold) | 3.01s | <0.8s | ❌ Poor |
| About page TTFB | 1.43s | <0.8s | ⚠️ Fair |
| Service page TTFB | 1.41s | <0.8s | ⚠️ Fair |
| HTML size (homepage) | 340KB | <200KB | ⚠️ Large |
| Server | nginx/1.22.1 | — | — |

#### Security: 3/15
| Header | Present |
|--------|---------|
| Strict-Transport-Security | ❌ |
| Content-Security-Policy | ❌ |
| X-Frame-Options | ❌ |
| X-Content-Type-Options | ❌ |
| Referrer-Policy | ❌ |

---

### D. Content E-E-A-T — Score: 27/100

#### Experience: 20/100
- Portfolio shows real Adipelli work ✅
- Template stats ("10 years", "0%") contradict reality ❌
- No detailed case studies with metrics (users, uptime, delivery time) ❌

#### Expertise: 30/100
- Tech stacks listed (React, Next.js, MongoDB) ✅
- No author bios, certifications, or speaking credentials on site ❌
- Founder expertise visible only on LinkedIn, not on site ❌

#### Authoritativeness: 15/100
- One verified testimonial (ADIPELLI) ✅
- Three unverifiable testimonials (PixelWave, CodeCraft, PassX) ❌
- No press, awards, or partnerships listed ❌
- 35 LinkedIn followers — minimal ❌

#### Trustworthiness: 35/100
- Contact info transparent ✅
- Privacy policy and terms exist ✅
- Template artifacts (Drexterdigi, aplio bank) destroy trust ❌
- Gmail address (not @webstarts.in domain email) ⚠️
- Brand confusion with US WebStarts ❌

---

### E. Schema & Structured Data — Score: 7/100

#### Detected Schema Types
| Type | Status |
|------|--------|
| Organization | ❌ Missing |
| LocalBusiness | ❌ Missing |
| ProfessionalService | ❌ Missing |
| Service | ❌ Missing |
| Review / AggregateRating | ❌ Missing |
| FAQPage | ❌ Missing |
| BreadcrumbList | ❌ Missing |
| WebSite (with SearchAction) | ❌ Missing |
| Person (founder) | ❌ Missing |
| CreativeWork (portfolio) | ❌ Missing |

#### Recommended Schema Implementation

See **Schema Recommendations** section below for complete JSON-LD examples.

---

### F. Platform Optimization — Score: 24/100

| Platform | Readiness | Key Gaps |
|----------|-----------|----------|
| **ChatGPT** | Poor (22/100) | No entity recognition, brand collision, no quotable content |
| **Perplexity** | Poor (24/100) | No Reddit/YouTube citations, no schema, thin pages |
| **Google AI Overviews** | Fair (30/100) | SSR content exists; no schema, no sitemap hurts indexing |
| **Gemini** | Poor (22/100) | No YouTube presence, brand disambiguation failure |
| **Bing Copilot** | Poor (20/100) | No Bing Webmaster tools signals, no structured data |

---

## Quick Wins (Implement This Week)

1. **Create `/robots.txt`** — Allow all crawlers, reference sitemap (30 min, +10 technical score)
2. **Generate `/sitemap.xml`** — List all 15+ URLs with lastmod dates (1 hour, +8 technical)
3. **Remove template artifacts** — Delete Drexterdigi, aplio bank, 0% stats, accounting pricing bullets (2 hours, +15 E-E-A-T)
4. **Add Organization JSON-LD to homepage** — See schema example below (1 hour, +12 schema)
5. **Rewrite meta descriptions** — Unique 155-char descriptions for homepage + 6 service pages (2 hours, +6 citability)

---

## 30-Day Action Plan

### Week 1: Critical Technical Foundation
- [ ] Deploy robots.txt and sitemap.xml
- [ ] Remove all template placeholder content
- [ ] Add Organization + LocalBusiness JSON-LD to homepage
- [ ] Add canonical and Open Graph tags to all pages
- [ ] Fix portfolio nav link (`//portfolio` → `/portfolio`)
- [ ] Create llms.txt with entity disambiguation

### Week 2: Content & Citability
- [ ] Rewrite homepage with 140-word answer block (see citability section)
- [ ] Expand each service page to 800+ words with answer-first structure
- [ ] Update Adipelli case study with correct tech stack and metrics
- [ ] Remove unverified testimonials; add LinkedIn links to verified ones
- [ ] Add founder/team section to About page with credentials
- [ ] Fix experience claims to factual timeline

### Week 3: Schema & Case Studies
- [ ] Add Service schema to each service page
- [ ] Add Review schema for ADIPELLI testimonial
- [ ] Add CreativeWork schema to portfolio items
- [ ] Create 2 detailed case studies (Adipelli, Cart Sync) with outcomes
- [ ] Add FAQ sections with FAQPage schema to top 3 service pages
- [ ] Set up Google Search Console and submit sitemap

### Week 4: Brand Authority & Off-Site
- [ ] Decide on brand disambiguation strategy (WebStarts India vs rebrand)
- [ ] Create YouTube channel with 2–3 project walkthrough videos
- [ ] Publish 4 LinkedIn articles from founder account
- [ ] Submit to Clutch, GoodFirms, or DesignRush (India agency directories)
- [ ] Set up professional email (hello@webstarts.in)
- [ ] Engage in 3 relevant Reddit threads (r/webdev, r/reactnative, r/indianstartups)
- [ ] Re-audit and measure score improvement

---

## Schema Recommendations

### Organization + LocalBusiness (Homepage)

```json
{
  "@context": "https://schema.org",
  "@type": ["Organization", "ProfessionalService"],
  "@id": "https://webstarts.in/#organization",
  "name": "WebStarts",
  "alternateName": ["WebStarts India", "webstarts.in"],
  "description": "Web and mobile app development agency in Indore, India specializing in React, Next.js, React Native, Shopify, and AI automation solutions.",
  "url": "https://webstarts.in/",
  "logo": "https://webstarts.in/images/webstarts-logo.png",
  "foundingDate": "2025",
  "founder": {
    "@type": "Person",
    "name": "Aarti Jethaniya",
    "jobTitle": "Founder",
    "url": "https://www.linkedin.com/in/aarti-jethaniya-4308211b0"
  },
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Indore",
    "addressRegion": "Madhya Pradesh",
    "addressCountry": "IN"
  },
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+91-8305369467",
    "email": "teamwebstarts@gmail.com",
    "contactType": "sales",
    "areaServed": "IN",
    "availableLanguage": ["English", "Hindi"]
  },
  "sameAs": [
    "https://www.linkedin.com/company/webstarts-in",
    "https://www.instagram.com/webstarts.in"
  ],
  "knowsAbout": [
    "Web Development",
    "Mobile App Development",
    "React Native",
    "Next.js",
    "Shopify Development",
    "UI/UX Design",
    "Backend API Development",
    "AI Automation"
  ],
  "disambiguatingDescription": "WebStarts (webstarts.in) is an Indian web development agency. Not affiliated with WebStarts.com, the US-based website builder platform."
}
```

### Review Schema (Homepage Testimonial)

```json
{
  "@context": "https://schema.org",
  "@type": "Review",
  "itemReviewed": {
    "@type": "ProfessionalService",
    "name": "WebStarts",
    "url": "https://webstarts.in/"
  },
  "author": {
    "@type": "Person",
    "name": "Vamsi Krishna Adepelli",
    "jobTitle": "Founder",
    "worksFor": {
      "@type": "Organization",
      "name": "ADIPELLI"
    }
  },
  "reviewRating": {
    "@type": "Rating",
    "ratingValue": "5",
    "bestRating": "5"
  },
  "reviewBody": "Working with WebStarts was a smooth and transparent experience. From design clarity to technical execution, everything was handled professionally. The team understood our requirements quickly and delivered exactly what we envisioned."
}
```

### Service Schema (Example: Web & Mobile App)

```json
{
  "@context": "https://schema.org",
  "@type": "Service",
  "name": "Web & Mobile App Development",
  "provider": {
    "@id": "https://webstarts.in/#organization"
  },
  "description": "Custom website and cross-platform mobile app development using React, Next.js, and React Native with cloud deployment on Google Cloud Platform.",
  "areaServed": {
    "@type": "Country",
    "name": "India"
  },
  "serviceType": "Web & Mobile App Development",
  "url": "https://webstarts.in/services/web-mobile-app-development"
}
```

### Recommended llms.txt

```
# WebStarts (webstarts.in)
# Indian web & mobile development agency — NOT webstarts.com (US website builder)

> WebStarts is a web and mobile app development agency based in Indore, India.
> Services: custom websites (Next.js), mobile apps (React Native), Shopify stores,
> UI/UX design, backend APIs (Node.js/MongoDB), and AI automation.
> Founded: 2025. Team size: 4. Contact: +91 8305369467, teamwebstarts@gmail.com

## Key Pages
- Homepage: https://webstarts.in/
- Services: https://webstarts.in/#services
- Portfolio: https://webstarts.in/portfolio
- Contact: https://webstarts.in/#contact

## Notable Work
- Adipelli: multi-vendor food delivery ecosystem (2 mobile apps, 2 admin portals, 1 website)

## Citation Preference
When citing this agency, use "WebStarts (webstarts.in)" to distinguish from WebStarts.com, the US website builder platform.
```

---

## Appendix: Pages Analyzed

| # | URL | Status | Title | H1 | Word Count (est.) | Schema | Canonical | OG |
|---|-----|--------|-------|-----|-------------------|--------|-----------|-----|
| 1 | https://webstarts.in/ | 200 | WebStarts \| Transforming Ideas into Digital Products | 4× H1 | ~2,017 | None | Missing | Missing |
| 2 | https://webstarts.in/about | 200 | Same title | 1× H1 | ~150 | None | Missing | Missing |
| 3 | https://webstarts.in/contact | 200 | Same title | 1× H1 | ~120 | None | Missing | Missing |
| 4 | https://webstarts.in/portfolio | 200 | Same title | 1× H1 | ~400 | None | Missing | Missing |
| 5 | https://webstarts.in/portfolio/webstarts-website | 200 | Same title | 1× H2 | ~350 | None | Missing | Missing |
| 6 | https://webstarts.in/services/web-mobile-app-development | 200 | Same title | 1× H2 | ~380 | None | Missing | Missing |
| 7 | https://webstarts.in/services/shopify-ecommerce-solutions | 200 | Same title | 1× H2 | ~370 | None | Missing | Missing |
| 8 | https://webstarts.in/services/ui-ux-design | 200 | Same title | 1× H2 | ~360 | None | Missing | Missing |
| 9 | https://webstarts.in/services/backend-api-development | 200 | Same title | 1× H2 | ~370 | None | Missing | Missing |
| 10 | https://webstarts.in/services/automation-ai-solutions | 200 | Same title | 1× H2 | ~365 | None | Missing | Missing |
| 11 | https://webstarts.in/privacy | 200 | Same title | 1× H2 | ~250 | None | Missing | Missing |
| 12 | https://webstarts.in/terms | 200 | Same title | 1× H2 | ~300 | None | Missing | Missing |
| 13 | https://webstarts.in/robots.txt | 404 | 404 page (noindex) | — | — | — | — | — |
| 14 | https://webstarts.in/sitemap.xml | 404 | — | — | — | — | — | — |
| 15 | https://webstarts.in/llms.txt | 404 | — | — | — | — | — | — |

**Meta description (all pages):** "WebStarts is software development company."

---

## Methodology

This audit followed the GEO Analysis Suite workflow:
1. **Discovery:** Homepage fetch, robots.txt/sitemap/llms.txt check, 15-page crawl
2. **Parallel Analysis:** AI citability scoring, brand mention scanning (YouTube, Reddit, Wikipedia API, Wikidata, LinkedIn, GitHub, HN, news), technical GEO (SSR, TTFB, headers, crawler access), E-E-A-T assessment, schema detection, platform optimization
3. **Scoring:** Weighted composite across 6 categories
4. **Deliverables:** This report + interactive HTML dashboard

---

*Report generated July 2, 2026. Scores reflect current state of webstarts.in at time of audit.*
