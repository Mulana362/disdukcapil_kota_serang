import os from "node:os";
import type { NextConfig } from "next";

function getLocalDevOrigins(): string[] {
  const origins = new Set<string>([
    "localhost",
    "127.0.0.1",
    "192.168.43.193",
    "*.local",
  ]);
  try {
    const nets = os.networkInterfaces();
    for (const list of Object.values(nets)) {
      for (const net of list || []) {
        if (net.address && net.family === "IPv4" && net.address !== "0.0.0.0") {
          origins.add(net.address);
        }
      }
    }
  } catch {
    // Ignore interface lookup errors
  }
  return Array.from(origins);
}

const config: NextConfig = {
  allowedDevOrigins: getLocalDevOrigins(),
  cacheComponents: false,
  experimental: {
    serverActions: { bodySizeLimit: "50mb" },
    cpus: 1,
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/formulir-resmi/:file*.pdf",
        headers: [
          { key: "Content-Type", value: "application/pdf" },
          { key: "Content-Disposition", value: "inline" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default config;
