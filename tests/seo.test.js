const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { origin } = require('../tools/seo.cjs');

const root = join(__dirname, '..');
const dist = name => readFileSync(join(root, 'dist', name), 'utf8');
const publicPaths = ['/', '/services', '/funding', '/incubation', '/approach', '/process', '/contact', '/privacy'];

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
