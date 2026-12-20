// node src/debug/testCrawl.js <url>
// Shows which links the crawler would follow from a page. Nothing is saved.
const { fetchPage } = require('../services/scraperService');
const { pickLinks } = require('../services/crawlerService');

(async () => {
  const url = process.argv[2];
  if (!url) {
    console.log('Usage: node src/debug/testCrawl.js <url>');
    return;
  }

  const page = await fetchPage(url);
  console.log(`Text: ${page.text.length} characters, links on the page: ${page.links.length}`);

  const picked = pickLinks(page.links, url, 40);
  console.log(`\nWould follow ${picked.length} link(s):`);
  picked.forEach((l) => console.log('  +', l));

  const host = new URL(url).hostname;
  const skipped = page.links
    .filter((l) => {
      try {
        return new URL(l.url).hostname === host && !picked.includes(l.url);
      } catch {
        return false;
      }
    })
    .slice(0, 15);
  console.log('\nSample of same-site links that were skipped:');
  skipped.forEach((l) => console.log('  -', l.url, l.text ? `("${l.text}")` : ''));
})().catch((err) => console.error('FAILED:', err.message));