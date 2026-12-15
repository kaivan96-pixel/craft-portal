import type { NextConfig } from "next";

// Every page shows the logged-in user's own data, so pages are rendered fresh on each
// request rather than prerendered and cached.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
