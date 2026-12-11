import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "example.supabase.co";

const config: NextConfig = {
  serverExternalPackages: ["@react-pdf/renderer"],
  outputFileTracingIncludes: {
    "/unduh/[versi]": ["./lib/pdf/fonts/**"],
    "/admin/unduh": ["./lib/pdf/fonts/**"],
    "/opengraph-image": ["./lib/pdf/fonts/**"],
    "/cv-khusus/[token]": ["./lib/pdf/fonts/**"],
    "/admin/kartu/gambar": ["./lib/pdf/fonts/**"],
    "/admin/kartu/pdf": ["./lib/pdf/fonts/**"],
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default config;
