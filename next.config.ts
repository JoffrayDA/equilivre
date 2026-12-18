import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Autorise le téléphone sur le réseau local à charger le serveur de dev.
  allowedDevOrigins: ["192.168.1.186"],
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
