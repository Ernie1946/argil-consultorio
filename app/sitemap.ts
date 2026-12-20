import type { MetadataRoute } from 'next'

const BASE = 'https://consultorio.argil.org'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${BASE}/`, changeFrequency: 'monthly', priority: 1 },
    { url: `${BASE}/manual`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE}/presentacion`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE}/registro`, changeFrequency: 'yearly', priority: 0.8 },
    { url: `${BASE}/privacidad`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${BASE}/terminos`, changeFrequency: 'yearly', priority: 0.3 },
  ]
}
