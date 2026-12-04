import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config, { isServer }) {
    if (!isServer) {
      // Respect PptxGenJS's browser:false mappings for its Node-only media readers.
      // Webpack handles node: schemes before package browser mappings, so strip
      // the prefix only for these imports issued by PptxGenJS in the client build.
      const { NormalModuleReplacementPlugin } = require('next/dist/compiled/webpack/webpack').webpack;
      config.plugins ||= [];
      config.plugins.push(new NormalModuleReplacementPlugin(/^node:(fs|https)$/, resource => {
        if (/[\\/]pptxgenjs[\\/]/.test(resource.context)) {
          resource.request = resource.request.slice(5);
        }
      }));
    }
    return config;
  },
  serverExternalPackages: ['firebase-admin'],
  outputFileTracingRoot: path.resolve(fileURLToPath(new URL('..', import.meta.url))),
  outputFileTracingIncludes: { '/api/revisao/*': ['../content/revisao-enem/**/*'] },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
