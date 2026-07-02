import re, json
html = open(r'C:\Users\lenovo\.cursor\projects\d-adibili-adipelli\agent-tools\422eac22-7366-45c3-b41e-70de0aacab10.txt', encoding='utf-8', errors='ignore').read()
out = {}
out['title'] = (re.search(r'<title>([^<]+)</title>', html) or [None, 'N/A'])[1]
out['meta_desc'] = (re.search(r'name="description" content="([^"]+)"', html) or [None, 'MISSING'])[1]
out['canonical'] = (re.search(r'rel="canonical" href="([^"]+)"', html) or [None, 'MISSING'])[1]
out['og'] = dict(re.findall(r'property="og:([^"]+)" content="([^"]+)"', html))
out['json_ld_count'] = len(re.findall(r'application/ld\+json', html))
out['h1s'] = [h.strip()[:100] for h in re.findall(r'<h1[^>]*>([^<]+)', html)]
out['robots_meta'] = (re.search(r'name="robots" content="([^"]+)"', html) or [None, 'none'])[1]
text = re.sub(r'<[^>]+>', ' ', html)
out['word_count'] = len(text.split())
out['ssr_checks'] = {p: p in html for p in ['We Grow Your Business Digitally', 'ADIPELLI', 'Vamsi Krishna', 'React, Next.js', 'teamwebstarts@gmail.com']}
print(json.dumps(out, indent=2))
