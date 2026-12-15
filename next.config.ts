import type { NextConfig } from "next";

// Always use the deployed Railway API. Set API_BACKEND_URL to override (e.g. a local backend).
const defaultApiBackendUrl = "https://studenttaskmanagerbackend-production-2378bf4e.up.railway.app";
const apiBackendUrl = (process.env.API_BACKEND_URL || defaultApiBackendUrl).replace(/\/$/, "");

const nextConfig: NextConfig = {
    cacheComponents: true,
    partialPrefetching: true,

    async rewrites() {
        return [
            {
                source: "/api/:path*",
                destination: `${apiBackendUrl}/api/:path*`,
            },
        ];
    },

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
