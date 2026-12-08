import type { NextConfig } from "next";

const defaultApiBackendUrl =
    process.env.NODE_ENV === "development"
        ? "http://localhost:8001"
        : "https://studenttaskmanagerbackend-production-2378bf4e.up.railway.app";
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
