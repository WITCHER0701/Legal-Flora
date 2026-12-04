// Source of truth for search metadata. Run npm run seo:refresh after editing.
const fs = require('node:fs');
const path = require('node:path');
const origin = 'https://www.legalflora.com';
const brand = 'Legal Flora';
const legalName = 'Legal Flora Business Solution LLP';
const pages = {
  index: { title: `${legalName} | Business Consultants in Jaipur`, label: 'Home', description: 'Official website of Legal Flora Business Solution LLP, a Jaipur consultancy for company registration, GST, licences, funding applications and startup support.' },
  services: { title: 'Startup & MSME Business Services in Jaipur | Legal Flora', label: 'Business services', description: 'Explore Legal Flora’s Jaipur business services for startups, MSMEs and NGOs, including registrations, compliance, licences, funding and digital support.', services: ['Business registration support', 'GST registration and taxation support', 'MSME/Udyam and DPIIT application support', 'Trademark and compliance support'] },
  'company-registration-jaipur': {
    title: 'Company Registration Services in Jaipur | Legal Flora',
    label: 'Company registration', parent: 'services',
    description: 'Get help preparing a private limited company, OPC or LLP registration in Jaipur. Learn what to bring and how Legal Flora supports the filing.',
    services: ['Company and LLP registration support']
  },
  'gst-services-jaipur': {
    title: 'GST Registration & Return Filing in Jaipur | Legal Flora',
    label: 'GST services', parent: 'services',
    description: 'Get help with GST registration, return preparation, notices and refunds in Jaipur. See what records to have ready before contacting Legal Flora.',
    services: ['GST registration and return filing support']
  },
  funding: { title: 'Startup & MSME Funding Application Support | Legal Flora', label: 'Funding application support', description: 'Get help reviewing startup and MSME funding options, checking eligibility and preparing grant, loan and subsidy applications with Legal Flora in Jaipur.', services: ['Startup and MSME funding application support'] },
  incubation: { title: 'Startup Incubation Support in Jaipur | Legal Flora', label: 'Startup incubation support', description: 'Prepare for startup incubation with Legal Flora in Jaipur: application guidance, pitch readiness, mentorship connections and seed funding application support.', services: ['Startup incubation application support'] },
  approach: { title: 'Our Business Consultancy Approach | Legal Flora Jaipur', label: 'Our approach', description: 'Learn how Legal Flora supports startups and MSMEs with tailored guidance, clear next steps, agreed fees and one point of contact in Jaipur.' },
  process: { title: 'Consultation & Application Process | Legal Flora Jaipur', label: 'Our process', description: 'See how Legal Flora handles business enquiries, document checks, research, application preparation and delivery for startups, MSMEs and NGOs.' },
  contact: { title: 'Contact Legal Flora | Business Consultants in Jaipur', label: 'Contact', description: 'Contact Legal Flora Business Solution LLP in Jaipur for startup, MSME and NGO consultancy. Call +91 9358849638 or request a free 30-minute consultation.' },
  privacy: { title: 'Privacy & Website Data Use | Legal Flora', label: 'Privacy', description: 'Read how Legal Flora handles consultation enquiries, optional website analytics, cookies and admin sessions, and how to request removal of your details.' }
};
const pageUrl = key => origin + (key === 'index' ? '/' : '/' + key);
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function metadata(key) {
  const page = pages[key], url = pageUrl(key);
  const organization = {
    '@type': 'Organization', '@id': origin + '/#organization',
    name: brand, legalName, url: origin + '/',
    logo: { '@type': 'ImageObject', url: origin + '/logo.webp', width: 600, height: 600 },
    telephone: '+91-9358849638', email: 'info@legalflora.com',
    address: { '@type': 'PostalAddress', addressLocality: 'Jaipur', addressRegion: 'Rajasthan', addressCountry: 'IN' },
    contactPoint: { '@type': 'ContactPoint', telephone: '+91-9358849638', email: 'info@legalflora.com', contactType: 'customer service' }
  };
  const graph = [organization,
    { '@type': 'WebSite', '@id': origin + '/#website', url: origin + '/', name: brand, alternateName: legalName, publisher: { '@id': organization['@id'] }, inLanguage: 'en-IN' },
    { '@type': key === 'contact' ? 'ContactPage' : 'WebPage', '@id': url + '#webpage', url, name: page.title, description: page.description, inLanguage: 'en-IN', isPartOf: { '@id': origin + '/#website' }, about: { '@id': organization['@id'] }, ...(key !== 'index' ? { breadcrumb: { '@id': url + '#breadcrumb' } } : {}) }
  ];
  if (key !== 'index') {
    const trail = page.parent ? ['index', page.parent, key] : ['index', key];
    graph.push({ '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
      itemListElement: trail.map((entry, index) => ({
        '@type': 'ListItem', position: index + 1, name: pages[entry].label, item: pageUrl(entry)
      }))
    });
  }
  for (const [index, name] of (page.services || []).entries()) graph.push({ '@type': 'Service', '@id': url + '#service-' + (index + 1), name, url, provider: { '@id': organization['@id'] }, areaServed: { '@type': 'City', name: 'Jaipur' } });
  return `<!-- SEO: generated by tools/seo.cjs -->
    <title>${escape(page.title)}</title>
    <meta name="description" content="${escape(page.description)}">
    <meta name="robots" content="index, follow, max-image-preview:large">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Legal Flora">
    <meta property="og:locale" content="en_IN">
    <meta property="og:title" content="${escape(page.title)}">
    <meta property="og:description" content="${escape(page.description)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${origin}/logo.webp">
    <meta property="og:image:width" content="600">
    <meta property="og:image:height" content="600">
    <meta property="og:image:alt" content="Legal Flora Business Solution LLP logo">
    <meta name="twitter:card" content="summary">
    <meta name="twitter:title" content="${escape(page.title)}">
    <meta name="twitter:description" content="${escape(page.description)}">
    <meta name="twitter:image" content="${origin}/logo.webp">
    <meta name="twitter:image:alt" content="Legal Flora Business Solution LLP logo">
    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')}</script>
    <!-- /SEO -->`;
}

function refresh(root) {
  for (const key of Object.keys(pages)) {
    const file = path.join(root, key + '.html');
    let html = fs.readFileSync(file, 'utf8').replace(/\s*<!-- SEO: generated[\s\S]*?<!-- \/SEO -->/g, '');
    html = html.replace(/\s*<title>[\s\S]*?<\/title>/gi, '')
      .replace(/\s*<meta\s+(?:name="(?:description|keywords|robots|twitter:[^"]+)"|property="og:[^"]+")[\s\S]*?>/gi, '')
      .replace(/\s*<link\s+rel="canonical"[^>]*>/gi, '')
      .replace('</head>', '    ' + metadata(key) + '\n</head>');
    fs.writeFileSync(file, html);
  }
}

function writeCrawlFiles(outdir, preview = false) {
  fs.writeFileSync(path.join(outdir, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /api/\n' + (preview ? '' : `\nSitemap: ${origin}/sitemap.xml\n`));
  fs.writeFileSync(path.join(outdir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(pages).map(key => `  <url><loc>${pageUrl(key)}</loc></url>`).join('\n')}\n</urlset>\n`);
}
module.exports = { origin, pages, pageUrl, metadata, refresh, writeCrawlFiles };
if (require.main === module) {
  refresh(path.resolve(__dirname, '..'));
  console.log(`Refreshed SEO metadata for ${Object.keys(pages).length} public pages.`);
}
