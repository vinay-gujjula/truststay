import { NextResponse } from 'next/server';
import { scrapeAirbnbListing } from '../../../lib/scraper';
import { checkUsage, incrementUsage, isPaidUser } from '../../../lib/usage';

export async function POST(request) {
  try {
    const body = await request.json();
    const { mode, reviews, url, isPaid } = body;

    // Get user IP
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1';

    // Check usage limits for free users
    const paid = isPaid || isPaidUser(ip);
    if (!paid) {
      const usage = checkUsage(ip);
      if (!usage.isAllowed) {
        return NextResponse.json(
          {
            error: 'free_limit_reached',
            message:
              'You have used all 3 free reports this month. Upgrade to Pro for unlimited reports.',
            usage: {
              used: usage.used,
              limit: usage.limit,
              remaining: 0,
            },
          },
          { status: 429 }
        );
      }
    }

    let reviewsText = '';
    let listingContext = '';

    if (mode === 'url') {
      // Validate Airbnb URL
      if (!url || !url.includes('airbnb')) {
        return NextResponse.json(
          {
            error: 'invalid_url',
            message:
              'Please enter a valid Airbnb listing URL (e.g., https://www.airbnb.com/rooms/12345)',
          },
          { status: 400 }
        );
      }

      try {
        const listing = await scrapeAirbnbListing(url);

        if (!listing.reviews || listing.reviews.length === 0) {
          return NextResponse.json(
            {
              error: 'no_reviews',
              message:
                'No reviews found for this listing. The listing may be new or the page structure may have changed.',
            },
            { status: 422 }
          );
        }

        reviewsText = listing.reviews.join('\n\n---\n\n');
        listingContext = `
LISTING CONTEXT:
- Title: ${listing.listingTitle}
- Description: ${listing.listingDescription}
- Amenities: ${listing.amenities.join(', ') || 'Not available'}
- Total Reviews Found: ${listing.reviewCount}
`;
      } catch (scrapeError) {
        console.error('Scraping error:', scrapeError);
        return NextResponse.json(
          {
            error: 'scrape_failed',
            message: `Failed to scrape listing: ${scrapeError.message}. Please try pasting reviews manually instead.`,
          },
          { status: 500 }
        );
      }
    } else {
      // Paste mode
      if (!reviews || reviews.trim().length < 50) {
        return NextResponse.json(
          {
            error: 'too_short',
            message:
              'Please paste at least 50 characters of review text for meaningful analysis.',
          },
          { status: 400 }
        );
      }
      reviewsText = reviews.trim();
    }

    // Build prompt
    const prompt = `You are an expert Airbnb trust analyst. Analyze these reviews for fake patterns and trustworthiness.

${listingContext}

REVIEWS:
${reviewsText}

Detect: fake signals (vague praise, similar language, burst posting), red flags (amenity discrepancies, repeated complaints), genuine positives (specific details, personal stories).

Respond ONLY in this JSON (no markdown, no code fences, no extra text):
{
  "trustScore": <0-100>,
  "verdict": "<one sentence>",
  "redFlags": ["<item 1>", "<item 2>", "<item 3>"],
  "fakeReviewSignals": ["<item 1>", "<item 2>"],
  "positives": ["<item 1>", "<item 2>", "<item 3>"],
  "recommendation": "<2-3 sentences>",
  "reviewsAnalyzed": <number>
}`;

    // Check for API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'config_error',
          message:
            'GEMINI_API_KEY is not configured. Please add it to your .env.local file.',
        },
        { status: 500 }
      );
    }

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 }
        })
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API error:', response.status, errText);
      return NextResponse.json(
        {
          error: 'ai_error',
          message: `AI service error (${response.status}). Please try again.`,
        },
        { status: 502 }
      );
    }

    const data = await response.json();
    const resultText = data.candidates[0].content.parts[0].text;
    const cleanJson = resultText.replace(/```json|```/g, "").trim();

    let analysis;
    try {
      analysis = JSON.parse(cleanJson);
    } catch (parseError) {
      console.error('Parse error:', parseError, 'Response:', resultText);
      analysis = {
        trustScore: 50,
        verdict: 'Analysis could not be fully completed. Please try again.',
        redFlags: ['Unable to parse detailed analysis'],
        fakeReviewSignals: ['Analysis incomplete'],
        positives: ['Reviews were submitted for analysis'],
        recommendation:
          'We encountered an issue analyzing these reviews. Please try again or paste reviews in a different format.',
        reviewsAnalyzed: 0,
      };
    }

    // Increment usage counter
    if (!paid) {
      incrementUsage(ip);
    }

    // Get updated usage
    const updatedUsage = checkUsage(ip);

    return NextResponse.json({
      success: true,
      analysis,
      usage: {
        used: updatedUsage.used,
        limit: updatedUsage.limit,
        remaining: updatedUsage.remaining,
      },
    });
  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      {
        error: 'server_error',
        message: `An unexpected error occurred: ${error.message}`,
      },
      { status: 500 }
    );
  }
}
