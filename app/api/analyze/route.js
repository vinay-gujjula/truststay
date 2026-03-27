import { NextResponse } from 'next/server';
import { scrapeUrl } from '../../../lib/scraper';
import { checkUsage, incrementUsage } from '../../../lib/usage';
import { getCachedAnalysis, setCachedAnalysis } from '../../../lib/cache';

export async function POST(request) {
  try {
    const body = await request.json();
    const { mode, reviews, url } = body;

    // Get user IP
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : '127.0.0.1';

    // Check usage limits
    const usage = await checkUsage(ip);
    if (!usage.isAllowed) {
      return NextResponse.json(
        {
          error: 'free_limit_reached',
          message:
            'You have used all 3 free reports this month. Please try again next month.',
          usage: {
            used: usage.used,
            limit: usage.limit,
            remaining: 0,
          },
        },
        { status: 429 }
      );
    }

    let reviewsText = '';
    let listingContext = '';

    if (mode === 'url') {
      // Validate URL
      if (!url || !url.startsWith('http')) {
        return NextResponse.json(
          {
            error: 'invalid_url',
            message:
              'Please enter a valid URL (e.g., https://any-website.com/product-or-place)',
          },
          { status: 400 }
        );
      }

      try {
        const scraped = await scrapeUrl(url);

        reviewsText = scraped.content;
        if (scraped.title) {
          listingContext = `\nPAGE CONTEXT:\n- Title: ${scraped.title}\n- URL: ${scraped.url}\n`;
        }
      } catch (scrapeError) {
        console.error('Scraping error:', scrapeError);
        return NextResponse.json(
          {
            error: 'scrape_failed',
            message: `Failed to scrape URL: ${scrapeError.message}. Please try pasting reviews manually instead.`,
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

    // Check cache first (24-hour cache)
    const cached = await getCachedAnalysis(reviewsText);
    if (cached) {
      // Still count usage even for cached results
      await incrementUsage(ip);
      const updatedUsage = await checkUsage(ip);
      return NextResponse.json({
        success: true,
        analysis: cached,
        cached: true,
        usage: {
          used: updatedUsage.used,
          limit: updatedUsage.limit,
          remaining: updatedUsage.remaining,
        },
      });
    }

    // Build prompt
    const prompt = `Analyze ALL the reviews provided. Do NOT judge fake vs real reviews. Simply summarize what people are genuinely saying.

${listingContext}

REVIEWS:
${reviewsText}

Respond ONLY in this exact JSON format (no markdown, no code fences, no extra text):
{
  "trustScore": <0-100 based on overall sentiment>,
  "verdict": "<one clear sentence summary>",
  "redFlags": ["<top 3 most common negatives people mention>"],
  "fakeReviewSignals": ["<top 2 concerns or warnings from reviews>"],
  "positives": ["<top 3 most common positives people mention>"],
  "recommendation": "<2-3 sentence plain English recommendation — is it worth it or not?>",
  "reviewsAnalyzed": <number of reviews detected>
}`;

    // Check for API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error: 'config_error',
          message: 'GEMINI_API_KEY is not configured.',
        },
        { status: 500 }
      );
    }

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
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
        recommendation: 'We encountered an issue analyzing these reviews. Please try again or paste reviews in a different format.',
        reviewsAnalyzed: 0,
      };
    }

    // Cache the result for 24 hours
    await setCachedAnalysis(reviewsText, analysis);

    // Increment usage
    await incrementUsage(ip);
    const updatedUsage = await checkUsage(ip);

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
