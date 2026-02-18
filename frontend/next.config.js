/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://0.0.0.0:3001'}/api/:path*`,
      },
    ];
  },
  allowedDevOrigins: ['*.replit.dev', '*.repl.co', '*.pike.replit.dev'],
  experimental: {},
};

module.exports = nextConfig;
