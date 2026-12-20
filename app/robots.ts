import type { MetadataRoute } from 'next'

// Google puede leer la presentación, el aviso y los términos; nada del sistema ni de pacientes
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/$', '/presentacion', '/manual', '/privacidad', '/terminos', '/registro', '/login'], disallow: '/' },
    sitemap: 'https://consultorio.argil.org/sitemap.xml',
  }
}
