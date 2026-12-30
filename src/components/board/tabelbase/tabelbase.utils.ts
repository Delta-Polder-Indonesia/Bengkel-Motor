export function buatIdBerikutnya(prefix: string, ids: string[], digits = 2) {
  const nomorTertinggi = ids.reduce((tertinggi, id) => {
    const match = id.match(/(\d+)$/);
    return match ? Math.max(tertinggi, Number(match[1])) : tertinggi;
  }, 0);
  return `${prefix}${String(nomorTertinggi + 1).padStart(digits, "0")}`;
}
