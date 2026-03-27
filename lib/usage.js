// Usage tracking with Supabase persistence
// Falls back to in-memory if Supabase is not configured

import { supabase } from './supabase';

const FREE_LIMIT = 3;

// In-memory fallback
const memoryStore = new Map();

function getMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}`;
}

export async function checkUsage(ip) {
  const monthKey = getMonthKey();

  if (supabase) {
    try {
      const { data } = await supabase
        .from('users_usage')
        .select('usage_count')
        .eq('ip_address', ip)
        .eq('month_key', monthKey)
        .single();

      const used = data?.usage_count || 0;
      return {
        used,
        limit: FREE_LIMIT,
        remaining: Math.max(0, FREE_LIMIT - used),
        isAllowed: used < FREE_LIMIT,
      };
    } catch {
      // Fallback to memory
    }
  }

  const key = `${ip}:${monthKey}`;
  const used = memoryStore.get(key) || 0;
  return {
    used,
    limit: FREE_LIMIT,
    remaining: Math.max(0, FREE_LIMIT - used),
    isAllowed: used < FREE_LIMIT,
  };
}

export async function incrementUsage(ip) {
  const monthKey = getMonthKey();

  if (supabase) {
    try {
      const { data } = await supabase
        .from('users_usage')
        .select('id, usage_count')
        .eq('ip_address', ip)
        .eq('month_key', monthKey)
        .single();

      if (data) {
        await supabase
          .from('users_usage')
          .update({ usage_count: data.usage_count + 1, updated_at: new Date().toISOString() })
          .eq('id', data.id);
      } else {
        await supabase
          .from('users_usage')
          .insert({ ip_address: ip, month_key: monthKey, usage_count: 1 });
      }
      return;
    } catch {
      // Fallback to memory
    }
  }

  const key = `${ip}:${monthKey}`;
  const current = memoryStore.get(key) || 0;
  memoryStore.set(key, current + 1);
}
