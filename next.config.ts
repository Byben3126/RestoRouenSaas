import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev ouvert depuis le réseau local (tablette, téléphone) : Next 16 bloque sinon les autres hôtes que localhost
  allowedDevOrigins: ["desktop-o9dlt9p.local", "macbook-pro-de-clement.local"],
  experimental: {
    serverActions: {
      bodySizeLimit: '4mb',
    },
  },
};

export default nextConfig;
