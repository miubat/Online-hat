import createNextIntlPlugin from "next-intl/plugin";

// Finds src/i18n/request.js (Bangla / English text)
const withNextIntl = createNextIntlPlugin();

const BACKEND = process.env.BACKEND_URL || "http://localhost:4000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The browser calls /api and /uploads on this site, and Next passes them
  // to the backend. Same site, so the backend needs no CORS setup.
  async rewrites() {
    return [
      { source: "/api/:path*", destination: `${BACKEND}/api/:path*` },
      { source: "/uploads/:path*", destination: `${BACKEND}/uploads/:path*` },
    ];
  },
};

export default withNextIntl(nextConfig);
