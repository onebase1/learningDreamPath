const withMDX = require('@next/mdx')({
  extension: /\.mdx?$/,
  options: {
    // Remove the plugins for now as they're causing ESM issues
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    mdxRs: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' *.clerk.dev *.clerk.accounts.dev clerk.dreampathlearning.com *.stripe.com *.uploadthing.com *.mux.com",
              "style-src 'self' 'unsafe-inline' fonts.googleapis.com",
              "font-src 'self' fonts.gstatic.com",
              "img-src 'self' data: blob: *.supabase.co *.uploadthing.com utfs.io img.clerk.com *.clerk.dev *.clerk.accounts.dev *.stripe.com *.mux.com lh3.googleusercontent.com *.amazonaws.com",
              "connect-src 'self' *.clerk.dev *.clerk.accounts.dev clerk.dreampathlearning.com *.stripe.com *.supabase.co *.uploadthing.com utfs.io *.mux.com *.openai.com",
              "media-src 'self' blob: *.mux.com *.uploadthing.com utfs.io *.amazonaws.com",
              "worker-src 'self' blob:",
              // Updated frame-src to include S3 buckets, PDF viewers, and YouTube sample videos
              "frame-src 'self' *.stripe.com *.clerk.dev *.clerk.accounts.dev clerk.dreampathlearning.com *.amazonaws.com *.s3.amazonaws.com *.s3.eu-north-1.amazonaws.com docs.google.com mozilla.github.io www.youtube.com youtube.com",
              "object-src 'none'",
              "base-uri 'self'"
            ].join('; ')
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN' // Changed from DENY to SAMEORIGIN to allow your own iframes
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=()'
          }
        ]
      }
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "img.clerk.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com", 
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "s3.us-west-2.amazonaws.com",
        pathname: "/**",
      },
      // Add your S3 bucket for images too
      {
        protocol: "https",
        hostname: "myoasisbucket.s3.eu-north-1.amazonaws.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "dreampath-platform.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "dreampathlearning.com",
        pathname: "/**",
      }
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/webhook/clerk',
        destination: '/api/webhook/clerk',
        has: [
          {
            type: 'header',
            key: 'svix-id'
          }
        ]
      },
    ];
  },
  eslint: {
    ignoreDuringBuilds: false, // Enable ESLint checking
  },
  typescript: {
    ignoreBuildErrors: false, // Enable TypeScript error checking
  },
  output: "standalone",
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ["@svgr/webpack"],
    });

    return config;
  },
  pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
};

module.exports = withMDX(nextConfig);