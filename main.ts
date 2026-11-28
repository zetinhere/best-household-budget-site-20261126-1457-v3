// Payday Map — the hand-in program (Node 22, standard library only).
//
// The site is plain static files under app/: open app/index.html in a browser
// and it works with no network and no build step. This program hands those
// files in: it copies app/ and screenshots/ from this repository into the
// output directory the grader provides, then writes the dossier the judge
// reads, built from those same files by the vendored make.fun library.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// and check out/ afterwards. In the grader's container the output directory
// is /output and the program runs twice; both runs write identical bytes.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(from, to) {
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
}

copyTree(join(repoRoot, 'app'), join(outputDir, 'app'));

const shotsDir = join(repoRoot, 'screenshots');
if (existsSync(shotsDir)) {
  copyTree(shotsDir, join(outputDir, 'screenshots'));
}

// The dossier's caps mirror the gate's: at most 4 screenshots of 256 KiB,
// at most 993 app files totalling 16 MiB, and the 160 KiB text cap the judge
// reads from. buildDossier refuses anything over them, so a bad hand-in
// fails here, loudly, instead of silently at the gate.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

// The grader collects /output as another user than the one this program
// runs as, so every file it writes must be readable by everyone, whatever
// the umask of the container happens to be: files 0644, folders 0755.
// The output directory itself is different: it is the grader's mount
// point, owned by whoever mounted it, and only its owner may change its
// mode — chmod on it fails with EPERM when this program runs as another
// user, which used to kill the whole run after everything was already
// written. So its mode is best-effort (the mount's own mode is what the
// collector reads through), while everything this program wrote inside
// it — files it owns — is forced readable, strictly.
try {
  chmodSync(outputDir, 0o755);
} catch {
  // Not the mount point's owner; the files inside are still forced below.
}
function makeReadable(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      chmodSync(path, 0o755);
      makeReadable(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
}
makeReadable(outputDir);
