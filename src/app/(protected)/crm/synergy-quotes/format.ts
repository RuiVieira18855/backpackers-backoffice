export function formatRelativePt(date: Date): string {
  const now = Date.now();
  const then = date.getTime();
  const diffSec = Math.round((now - then) / 1000);

  if (diffSec < 60) return "agora mesmo";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `há ${diffH}h`;
  const diffD = Math.round(diffH / 24);
  if (diffD < 7) return `há ${diffD} dia${diffD === 1 ? "" : "s"}`;
  // Older than a week: show the date.
  return date.toLocaleDateString("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
