import type { NextConfig } from "next";
import { originBasemap } from "./src/lib/peta";

function tileOrigins() {
  return [
    originBasemap(process.env.NEXT_PUBLIC_MAP_TILE_URL),
    originBasemap(process.env.NEXT_PUBLIC_MAP_SATELLITE_TILE_URL),
  ].filter((origin): origin is string => !!origin).filter((origin, index, all) => all.indexOf(origin) === index).join(" ");
}

const config: NextConfig = {
  serverExternalPackages: ["@prisma/client", "exceljs"],
  devIndicators: false,
  async headers() {
    const tiles = tileOrigins();
    const csp = [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob:${tiles ? ` ${tiles}` : ""}`,
      `connect-src 'self'${tiles ? ` ${tiles}` : ""}`,
      "font-src 'self' data:",
      "worker-src 'self' blob:",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
    ].join("; ");
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "geolocation=(), microphone=(), camera=()" },
        { key: "Content-Security-Policy", value: csp },
      ],
    }];
  },
};
export default config;
