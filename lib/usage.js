// In-memory usage tracking for MVP
// TODO: Replace with database (Supabase) for production

const usageStore = new Map();
const FREE_LIMIT = 3;

function getKey(ip) {
  const now = new Date();
  return `${ip}:${now.getFullYear()}-${now.getMonth() + 1}`;
}

export function checkUsage(ip) {
  const key = getKey(ip);
  const used = usageStore.get(key) || 0;
  const remaining = Math.max(0, FREE_LIMIT - used);
  return {
    used,
    limit: FREE_LIMIT,
    remaining,
    isAllowed: used < FREE_LIMIT,
  };
}

export function incrementUsage(ip) {
  const key = getKey(ip);
  const current = usageStore.get(key) || 0;
  usageStore.set(key, current + 1);
}

export function isPaidUser(ip) {
  const paidUsers = process.env.PAID_USERS || '';
  if (!paidUsers) return false;
  const list = paidUsers.split(',').map((s) => s.trim());
  return list.includes(ip);
}
