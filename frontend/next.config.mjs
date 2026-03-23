function getServiceUrl(envName, portEnvName, fallbackPort) {
  if (process.env[envName]) {
    return process.env[envName]
  }

  const port = process.env[portEnvName] || fallbackPort
  return `http://localhost:${port}`
}

const serviceUrls = {
  identity: getServiceUrl('IDENTITY_SERVICE_URL', 'IDENTITY_SERVICE_PORT', '4001'),
  mosque: getServiceUrl('MOSQUE_SERVICE_URL', 'MOSQUE_SERVICE_PORT', '4002'),
  prayerEvent: getServiceUrl('PRAYER_EVENT_SERVICE_URL', 'PRAYER_EVENT_SERVICE_PORT', '4003'),
  community: getServiceUrl('COMMUNITY_SERVICE_URL', 'COMMUNITY_SERVICE_PORT', '4004'),
  governance: getServiceUrl('GOVERNANCE_SERVICE_URL', 'GOVERNANCE_SERVICE_PORT', '4005'),
  library: getServiceUrl('LIBRARY_SERVICE_URL', 'LIBRARY_SERVICE_PORT', '4006'),
  finance: getServiceUrl('FINANCE_SERVICE_URL', 'FINANCE_SERVICE_PORT', '4007'),
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/mosques/:id/announcements',
        destination: `${serviceUrls.community}/api/mosques/:id/announcements`,
      },
      {
        source: '/api/mosques/:id/events',
        destination: `${serviceUrls.prayerEvent}/api/mosques/:id/events`,
      },
      {
        source: '/api/mosques/:id/books',
        destination: `${serviceUrls.library}/api/mosques/:id/books`,
      },
      {
        source: '/api/mosques/:id/goals',
        destination: `${serviceUrls.finance}/api/mosques/:id/goals`,
      },
      {
        source: '/api/auth/:path*',
        destination: `${serviceUrls.identity}/api/auth/:path*`,
      },
      {
        source: '/api/mosques/:path*',
        destination: `${serviceUrls.mosque}/api/mosques/:path*`,
      },
      {
        source: '/api/prayer-times/:path*',
        destination: `${serviceUrls.prayerEvent}/api/prayer-times/:path*`,
      },
      {
        source: '/api/events/:path*',
        destination: `${serviceUrls.prayerEvent}/api/events/:path*`,
      },
      {
        source: '/api/community/:path*',
        destination: `${serviceUrls.community}/api/community/:path*`,
      },
      {
        source: '/api/shura/:path*',
        destination: `${serviceUrls.governance}/api/shura/:path*`,
      },
      {
        source: '/api/library/:path*',
        destination: `${serviceUrls.library}/api/library/:path*`,
      },
      {
        source: '/api/finance/:path*',
        destination: `${serviceUrls.finance}/api/finance/:path*`,
      },
      {
        source: '/api/announcements/:path*',
        destination: `${serviceUrls.community}/api/announcements/:path*`,
      },
      {
        source: '/api/books/:path*',
        destination: `${serviceUrls.library}/api/books/:path*`,
      },
      {
        source: '/api/goals/:path*',
        destination: `${serviceUrls.finance}/api/goals/:path*`,
      },
    ]
  },
}

export default nextConfig
