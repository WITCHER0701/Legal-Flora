const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { origin } = require('../tools/seo.cjs');

const root = join(__dirname, '..');
const dist = name => readFileSync(join(root, 'dist', name), 'utf8');
const publicPaths = ['/', '/services', '/company-registration-jaipur', '/gst-services-jaipur', '/funding', '/incubation', '/approach', '/process', '/contact', '/privacy'];

test('built sitemap, canonical URLs, metadata and structured data agree', () => {
  const urls = publicPaths.map(path => origin + path);
  assert.deepEqual([...dist('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]), urls);
  assert.ok(dist('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.doesNotMatch(dist('robots.txt'), /Disallow: \/admin/);
  const titles = new Set();
  const descriptions = new Set();
  for (const [i, route] of publicPaths.entries()) {
    const filename = route === '/' ? 'index.html' : route.slice(1) + '.html';
    const html = dist(filename);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, filename);
    assert.doesNotMatch(html, /content="noindex|name="keywords"/);
    assert.deepEqual([...html.matchAll(/rel="canonical" href="(.*?)"/g)].map(match => match[1]), [urls[i]]);
    assert.equal(html.match(/property="og:url" content="(.*?)"/)[1], urls[i]);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
    assert.ok(graph.some(node => node['@id'] === urls[i] + '#webpage' && node.url === urls[i]));
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="(.*?)"/)[1]);
    for (const [, link] of html.matchAll(/<a\b[^>]*\bhref="(\/(?!\/)[^"#?]*)"/g)) {
      assert.ok(publicPaths.includes(link), filename + ' links to ' + link);
    }
  }
  assert.equal(titles.size, urls.length);
  assert.equal(descriptions.size, urls.length);
  assert.match(dist('admin.html'), /name="robots" content="noindex/);
  assert.match(dist('404.html'), /name="robots" content="noindex/);
  assert.ok(dist('logo.webp').length > 0);
});

test('the Jaipur service pages are reachable from the homepage and Services hub', () => {
  for (const route of ['/company-registration-jaipur', '/gst-services-jaipur']) {
    for (const page of ['index.html', 'services.html']) {
      const main = dist(page).match(/<main\b[\s\S]*?<\/main>/)[0];
      assert.ok(main.includes(`href="${route}"`), `${page} should have a contextual link to ${route}`);
    }
    const detail = dist(route.slice(1) + '.html');
    const graph = JSON.parse(detail.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
    const trail = graph.find(node => node['@type'] === 'BreadcrumbList').itemListElement;
    assert.deepEqual(trail.map(item => item.item), [origin + '/', origin + '/services', origin + route]);
    assert.ok(graph.some(node => node['@type'] === 'Service' && node.areaServed?.name === 'Jaipur'));
  }
});
