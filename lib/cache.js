// 24-hour analysis caching with Supabase
// Falls back to in-memory if Supabase is not configured

import { supabase } from './supabase';
import crypto from 'crypto';

// In-memory fallback cache
const memoryCache = new Map();

function generateCacheKey(text) {
  return crypto.createHash('md5').update(text).digest('hex');
}

export async function getCachedAnalysis(reviewsText) {
  const cacheKey = generateCacheKey(reviewsText);

  if (supabase) {
    try {
      const { data } = await supabase
        .from('analysis_cache')
        .select('analysis')
        .eq('cache_key', cacheKey)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (data) {
        return data.analysis;
      }
    } catch {
      // No cache hit or error — proceed without cache
    }
  }

  // Check memory fallback
  const cached = memoryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.analysis;
  }

  return null;
}

export async function setCachedAnalysis(reviewsText, analysis) {
  const cacheKey = generateCacheKey(reviewsText);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  if (supabase) {
    try {
      await supabase
        .from('analysis_cache')
        .upsert({
          cache_key: cacheKey,
          analysis,
          created_at: new Date().toISOString(),
          expires_at: expiresAt.toISOString(),
        }, { onConflict: 'cache_key' });
    } catch {
      // Fallback to memory
    }
  }

  // Always store in memory too
  memoryCache.set(cacheKey, {
    analysis,
    expiresAt: expiresAt.getTime(),
  });
}
