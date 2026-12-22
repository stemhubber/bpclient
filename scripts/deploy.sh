#!/usr/bin/env bash
# Deploys BitePilot to a Firebase project (pilot architecture, section 11).
#
# NOT RUN YET. Written in task 1.5. It needs the new Johannesburg project
# (step 6), and the app's settings pointing at that project instead of the
# old one. Until then the build check below refuses on purpose.
#
#   bash scripts/deploy.sh --project <id>          preview address only (default)
#   bash scripts/deploy.sh --project <id> --live   the real release
#
# What it does:
# 1. Refuses the old project, demo projects, uncommitted changes, and a build
#    that still points at the old project.
# 2. Runs every check (npm run check): tests, rules tests, build.
# 3. Preview: puts the site on a Firebase preview address that expires in 7
#    days, and stops. Try the release there first. Only the site is new
#    there: it talks to the functions and rules already live in the project,
#    so a release that changes them together is not fully tried by a preview.
# 4. Live, after you type the project ID: functions first, then rules, then
#    the site, so a page that is already open keeps working.
#
# It never touches git (no merge, pull or push): do those yourself first.
set -euo pipefail

OLD_PROJECT="order-sys-ba469"
PROJECT=""
LIVE=0

usage() {
  sed -n '8,9p' "$0" | sed 's/^# //'
  exit 1
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project) PROJECT="${2:-}"; shift 2 || usage ;;
    --live) LIVE=1; shift ;;
    *) echo "Unknown option: $1" >&2; usage ;;
  esac
done

refuse() {
  echo "Deploy refused: $1" >&2
  exit 1
}

[[ -n "$PROJECT" ]] || usage
# A real project ID only: 6 to 30 lowercase letters, digits and dashes.
[[ "$PROJECT" =~ ^[a-z][a-z0-9-]{4,28}[a-z0-9]$ ]] || refuse "\"$PROJECT\" is not a Firebase project ID."
[[ "$PROJECT" != "$OLD_PROJECT" ]] || refuse "$OLD_PROJECT is the old live project. The pilot never deploys there (handover, rule 1)."
[[ "$PROJECT" != demo-* ]] || refuse "$PROJECT is an emulator-only project. Use npm run dev instead."

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# Nicknames from .firebaserc could point anywhere, including the old project.
if grep -q "\"$PROJECT\"[[:space:]]*:" .firebaserc; then
  refuse "$PROJECT is a nickname in .firebaserc. Give the project ID itself."
fi
! grep -q "$OLD_PROJECT" .firebaserc || refuse ".firebaserc mentions $OLD_PROJECT. Remove it first."

# The release must be exactly a commit: no uncommitted changes and no local
# settings files, which the build would also read.
STATUS="$(git status --porcelain)" || refuse "git could not read the working folder."
[[ -z "$STATUS" ]] || refuse "there are uncommitted changes. Commit them, so the release matches a commit."
if compgen -G ".env*" > /dev/null; then
  refuse "a .env file is present. The build would read it, so the release would not match the commit."
fi
COMMIT="$(git rev-parse --short HEAD)"
echo "==> Releasing commit $COMMIT from branch $(git rev-parse --abbrev-ref HEAD) to $PROJECT"

echo "==> Installing exactly what the lock files list"
npm ci --no-fund --no-audit
npm --prefix functions ci --no-fund --no-audit

echo "==> Running every check"
npm run check

echo "==> Building the site"
CI=false npm run build

# The built site must point at the project being deployed, never the old
# one. Every file in the build is searched, not only the main one.
if grep -rqF "$OLD_PROJECT" build/; then
  refuse "the build still points at $OLD_PROJECT. Set the app's settings for $PROJECT first (step 6)."
fi
grep -rqF "projectId:\"$PROJECT\"" build/ || refuse "the build's Firebase settings are not for $PROJECT."

if [[ "$LIVE" -eq 0 ]]; then
  echo "==> Preview only: site on a preview address for 7 days"
  npx --no-install firebase hosting:channel:deploy "release-$COMMIT" --project "$PROJECT" --expires 7d
  echo "==> Preview done. Try it, then run again with --live. The preview uses the functions and rules already live."
  exit 0
fi

[[ -t 0 ]] || refuse "--live needs someone at the keyboard to type the project ID."
read -r -p "Type the project ID to release commit $COMMIT live to it: " ANSWER || refuse "no project ID was typed."
[[ "$ANSWER" == "$PROJECT" ]] || refuse "the project ID did not match."

echo "==> 1 of 3: functions"
npx --no-install firebase deploy --only functions --project "$PROJECT"
echo "==> 2 of 3: rules and indexes"
npx --no-install firebase deploy --only firestore:rules,firestore:indexes,storage --project "$PROJECT"
echo "==> 3 of 3: site"
npx --no-install firebase deploy --only hosting --project "$PROJECT"

echo "==> Released commit $COMMIT to $PROJECT."
