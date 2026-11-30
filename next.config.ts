import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  serverExternalPackages: ['@react-pdf/renderer', 'unpdf'],
  outputFileTracingIncludes: {
    '/api/**/*': [
      './node_modules/pdfkit/js/standard-fonts/**/*',
      './node_modules/pdfkit/js/data/**/*',
      './src/lib/pdf/fonts/**/*',
      './public/perkin-logo.jpg',
    ],
  },
};

export default nextConfig;
