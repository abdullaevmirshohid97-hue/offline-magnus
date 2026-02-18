/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  async rewrites() {
    if (process.env.NODE_ENV === 'development') {
      return [
        {
          source: '/api/:path*',
          destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://0.0.0.0:3001'}/api/:path*`,
        },
      ];
    }
    return [];
  },
  allowedDevOrigins: ['*.replit.dev', '*.repl.co', '*.pike.replit.dev'],
  experimental: {},
};

module.exports = nextConfig;
