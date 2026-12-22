// Bundles functions/src, and the shared rules in ../src/domain, into
// lib/index.js. The phone and the server then run the same copy of the
// order rules (pilot architecture, section 10). `--watch` rebuilds on change.
import { build, context } from "esbuild";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(here, "package.json"), "utf8"));

export const options = {
  absWorkingDir: here,
  entryPoints: ["src/index.js"],
  outfile: "lib/index.js",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  sourcemap: true,
  // Installed packages stay outside the bundle; only our own code goes in.
  external: Object.keys(pkg.dependencies || {}),
  logLevel: "warning",
};

if (process.argv.includes("--watch")) {
  const ctx = await context({ ...options, logLevel: "info" });
  await ctx.watch();
} else {
  await build(options);
}
