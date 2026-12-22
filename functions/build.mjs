// Bundles functions/src, and the shared rules in ../src/domain, into
// lib/index.js. The phone and the server then run the same copy of the
// order rules (pilot architecture, section 10). `--watch` rebuilds on change.
import { build, context } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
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

// In watch mode, files are written only when their content changed, so the
// watcher's first build does not rewrite the bundle while the emulator loads it.
const writeChangedOnly = {
  name: "write-changed-only",
  setup(build) {
    build.onEnd((result) => {
      for (const file of result.outputFiles || []) {
        let old = null;
        try {
          old = readFileSync(file.path);
        } catch {
          // Not written yet.
        }
        if (old && Buffer.compare(old, file.contents) === 0) continue;
        mkdirSync(dirname(file.path), { recursive: true });
        writeFileSync(file.path, file.contents);
      }
    });
  },
};

if (process.argv.includes("--watch")) {
  const ctx = await context({ ...options, write: false, plugins: [writeChangedOnly], logLevel: "info" });
  await ctx.watch();
} else {
  await build(options);
}
