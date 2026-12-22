// Bundles functions/src, and the shared rules in ../src/domain, into
// lib/index.js. The phone and the server then run the same copy of the
// order rules (pilot architecture, section 10). `--watch` rebuilds on change.
import { build, context } from "esbuild";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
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

// Files are written only when their content changed. A running emulator
// reloads the function whenever lib/ changes, and that has taken up to 97
// seconds on a slow computer, so neither the watcher's first build nor an
// `npm run reset` during `npm run dev` should rewrite an unchanged bundle.
// A changed file is written next to the old one and then renamed over it, so
// the emulator never reads a half-written bundle.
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
        const temporary = `${file.path}.${process.pid}.tmp`;
        writeFileSync(temporary, file.contents);
        renameSync(temporary, file.path);
      }
    });
  },
};

const settings = { ...options, write: false, plugins: [writeChangedOnly] };
if (process.argv.includes("--watch")) {
  const ctx = await context({ ...settings, logLevel: "info" });
  await ctx.watch();
} else {
  await build(settings);
}
