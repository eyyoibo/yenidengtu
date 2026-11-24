export function formatNumber(value, digits = 0) {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value || 0))
}

export function slugify(value) {
  const map = {
    ç: 'c', ğ: 'g', İ: 'i', I: 'i', ı: 'i', ö: 'o', ş: 's', ü: 'u',
  }
  return value
    .split('')
    .map((char) => map[char] || char)
    .join('')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
