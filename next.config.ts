import type { NextConfig } from "next";

const apiBackendUrl = (process.env.API_BACKEND_URL || "https://studenttaskmanagerbackend-production-2378bf4e.up.railway.app").replace(/\/$/, "");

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
