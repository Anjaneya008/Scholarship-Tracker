// Deadlines are stored as UTC dates, so we format them in UTC to avoid off-by-one days
export const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export function daysLeft(deadline) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(deadline).getTime() - todayUtc) / 86400000);
}
