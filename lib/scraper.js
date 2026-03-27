// Apify-based web scraper for any website
// Replaces the old Decodo/Airbnb-specific scraper

export async function scrapeUrl(targetUrl) {
  const APIFY_TOKEN = process.env.APIFY_API_TOKEN;

  if (!APIFY_TOKEN) {
    throw new Error('APIFY_API_TOKEN is not configured');
  }

  // Use Apify's Website Content Crawler to extract text from any page
  const response = await fetch(
    `https://api.apify.com/v2/acts/apify~website-content-crawler/run-sync-get-dataset-items?token=${APIFY_TOKEN}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        startUrls: [{ url: targetUrl }],
        maxCrawlPages: 1,
        crawlerType: 'cheerio',
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Apify API error (${response.status}): ${errText}`);
  }

  const results = await response.json();

  if (!results || results.length === 0) {
    throw new Error('No content returned from scraper');
  }

  const page = results[0];
  const pageText = page.text || page.markdown || '';
  const pageTitle = page.metadata?.title || page.title || '';

  if (!pageText || pageText.length < 50) {
    throw new Error('Page content is too short to analyze. Try pasting reviews manually.');
  }

  return {
    url: targetUrl,
    title: pageTitle,
    content: pageText,
  };
}
