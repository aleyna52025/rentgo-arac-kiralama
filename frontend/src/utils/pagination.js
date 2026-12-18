export function pageWindow(page, pageCount, siblings = 1) {
  const pages = new Set([1, pageCount, page])
  for (let i = 1; i <= siblings; i += 1) {
    pages.add(page - i)
    pages.add(page + i)
  }
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b)
  const out = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

export const pageCountOf = (count, pageSize) => Math.max(1, Math.ceil((count ?? 0) / pageSize))
