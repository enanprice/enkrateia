import type { NextConfig } from "next";

const config: NextConfig = {
  // PGlite ships WebAssembly and must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  poweredByHeader: false,
};

export default config;
