/**
 * Chữ viết tắt làm logo tạm khi chưa có file logo.
 * "KC Overseas Education" → "KO"; tên vốn đã là viết tắt ngắn ("BCA", "GSP") → giữ nguyên.
 */
export function initials(name: string, max = 2) {
  const words = name.split(/\s+/).filter(Boolean);
  if (words.length === 1 && words[0].length <= 4) return words[0].toUpperCase();
  return words
    .slice(0, max)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
