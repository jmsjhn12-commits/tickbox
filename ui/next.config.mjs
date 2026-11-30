import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** Static export: the build lands in out/ and can be served by any static host. */
export default {
  output: "export", images: { unoptimized: true }, poweredByHeader: false, reactStrictMode: true, trailingSlash: true,
  outputFileTracingRoot: dirname(fileURLToPath(import.meta.url)),
  // NEXT_DIST_DIR builds (e.g. while `next dev` holds .next) export into that dir; default builds export to out/
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  devIndicators: false,
};
