// Decodo Scraper API integration for Airbnb listing scraping

export async function scrapeAirbnbListing(airbnbUrl) {
  const DECODO_API_KEY = process.env.DECODO_API_KEY;

  if (!DECODO_API_KEY) {
    throw new Error('DECODO_API_KEY is not configured');
  }

  // Extract listing ID from URL
  const listingIdMatch = airbnbUrl.match(/rooms\/(\d+)/);
  const listingId = listingIdMatch ? listingIdMatch[1] : null;

  // Call Decodo Scraper API
  const response = await fetch('https://scraper-api.decodo.com/v2/scrape', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${DECODO_API_KEY}`,
    },
    body: JSON.stringify({
      url: airbnbUrl,
      render: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Decodo API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const html = data.content || data.body || data.html || '';

  if (!html) {
    throw new Error('No HTML content returned from scraper');
  }

  // Extract reviews from embedded JSON data
  let reviews = [];

  // Method 1: Look for review comments in JSON-LD or embedded script data
  const scriptMatches = html.match(/<script[^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const script of scriptMatches) {
    const content = script.replace(/<\/?script[^>]*>/gi, '');
    try {
      // Look for review data patterns
      const commentMatches = content.match(/"comments?"\s*:\s*"([^"]+)"/g) || [];
      for (const match of commentMatches) {
        const commentText = match
          .replace(/"comments?"\s*:\s*"/, '')
          .replace(/"$/, '');
        if (commentText.length > 10) {
          reviews.push(commentText);
        }
      }
    } catch (e) {
      // Continue to next script
    }
  }

  // Method 2: Fallback - look for review-like text patterns in HTML
  if (reviews.length === 0) {
    const reviewPatterns = [
      /data-review[^>]*>([^<]+)</gi,
      /class="[^"]*review[^"]*"[^>]*>([^<]{20,})</gi,
      /class="[^"]*comment[^"]*"[^>]*>([^<]{20,})</gi,
    ];

    for (const pattern of reviewPatterns) {
      let match;
      while ((match = pattern.exec(html)) !== null) {
        if (match[1] && match[1].length > 10) {
          reviews.push(match[1].trim());
        }
      }
      if (reviews.length > 0) break;
    }
  }

  // Extract listing title from <title> tag
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const listingTitle = titleMatch
    ? titleMatch[1].replace(/\s*[-|·].*$/, '').trim()
    : 'Unknown Listing';

  // Extract description from meta tag
  const descMatch = html.match(
    /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i
  );
  const listingDescription = descMatch ? descMatch[1].trim() : '';

  // Extract amenities
  const amenities = [];
  const amenityMatches =
    html.match(/class="[^"]*amenity[^"]*"[^>]*>([^<]+)</gi) || [];
  for (const match of amenityMatches) {
    const text = match.replace(/class="[^"]*"[^>]*>/, '').trim();
    if (text) amenities.push(text);
  }

  return {
    listingId,
    listingTitle,
    listingDescription,
    amenities,
    reviews,
    reviewCount: reviews.length,
  };
}
