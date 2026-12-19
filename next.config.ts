import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Autorise le téléphone sur le réseau local à charger le serveur de dev.
  allowedDevOrigins: ["192.168.1.186"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Import d'un CSV (Mes données) : jusqu'à 4 Mo, au-delà de la limite par défaut de 1 Mo.
    serverActions: { bodySizeLimit: "5mb" },
  },
};

export default nextConfig;
