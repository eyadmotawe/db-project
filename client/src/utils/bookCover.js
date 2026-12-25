const CATEGORY_META = {
  Science: {
    accent: '#2563eb',
    accentSoft: '#eff6ff',
    coverFrom: '#1d4ed8',
    coverTo: '#0b1d42',
    tagline: 'Physics, computing, and discovery',
  },
  Art: {
    accent: '#be185d',
    accentSoft: '#fdf2f8',
    coverFrom: '#be185d',
    coverTo: '#3b0724',
    tagline: 'Visual culture, design, and architecture',
  },
  Religion: {
    accent: '#b45309',
    accentSoft: '#fffbeb',
    coverFrom: '#b45309',
    coverTo: '#311a06',
    tagline: 'Comparative faith, theology, and scripture',
  },
  History: {
    accent: '#9a3412',
    accentSoft: '#fff7ed',
    coverFrom: '#9a3412',
    coverTo: '#2c1108',
    tagline: 'Civilizations, trade routes, and world events',
  },
  Geography: {
    accent: '#0f766e',
    accentSoft: '#f0fdfa',
    coverFrom: '#0f766e',
    coverTo: '#082c2a',
    tagline: 'Geopolitics, environments, and earth systems',
  },
};

const DEFAULT_META = {
  accent: '#2563eb',
  accentSoft: '#eff6ff',
  coverFrom: '#1e3a8a',
  coverTo: '#0b1d42',
  tagline: 'Curated titles from BookBase',
};

export function getCategoryMeta(category) {
  return CATEGORY_META[category] || DEFAULT_META;
}

export function getOpenLibraryCoverUrl(isbn) {
  if (!isbn) return null;
  const cleaned = String(isbn).replace(/[^0-9Xx]/g, '').toUpperCase();
  if (cleaned.length !== 10 && cleaned.length !== 13) return null;
  return `https://covers.openlibrary.org/b/isbn/${cleaned}-L.jpg?default=false`;
}

function isHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getBookCoverCandidates(coverImageUrl, isbn) {
  const candidates = [];

  if (isHttpUrl(coverImageUrl)) {
    candidates.push(coverImageUrl.trim());
  }

  const fallback = getOpenLibraryCoverUrl(isbn);
  if (fallback && !candidates.includes(fallback)) {
    candidates.push(fallback);
  }

  return candidates;
}
