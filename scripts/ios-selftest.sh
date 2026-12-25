#!/usr/bin/env bash
# Runs Echo in the iPhone simulator and lets it test itself (src/dev/selftest.ts).
#   VITE_SELFTEST=1 CAPACITOR=ios npm run build && npx cap sync ios
#   scripts/ios-selftest.sh path/to/App.app out-folder
# Needs a Mac with Xcode. GitHub runs it in .github/workflows/ios.yml.
set -euo pipefail
app="$1"
out="$2"
mkdir -p "$out"
id=com.ayk.echo

device=$(xcrun simctl list devices available -j | python3 -c '
import json, sys
found = [d for runtime, group in json.load(sys.stdin)["devices"].items() if "iOS" in runtime for d in group if d["name"].startswith("iPhone")]
plain = [d for d in found if "Pro" not in d["name"] and "Plus" not in d["name"] and "Air" not in d["name"]]
print((plain or found)[-1]["udid"])')
xcrun simctl list devices | grep "$device"
xcrun simctl boot "$device" || true
xcrun simctl bootstatus "$device" -b > /dev/null
xcrun simctl ui "$device" appearance light
xcrun simctl status_bar "$device" override --time 9:41 --batteryState charged --batteryLevel 100 || true
xcrun simctl install "$device" "$app"
xcrun simctl privacy "$device" grant microphone "$id"

# The first picture after a start can take a minute. Take it before the app is timed.
xcrun simctl io "$device" screenshot "$out/warm-up.png" > /dev/null 2>&1 || true
rm -f "$out/warm-up.png"

log="$out/console.txt"
: > "$log"
xcrun simctl launch --console-pty "$device" "$id" > "$log" 2>&1 &
runner=$!

seen=0
for _ in $(seq 1 420); do
  sleep 1
  total=$(wc -l < "$log")
  if [ "$total" -gt "$seen" ]; then
    while read -r name; do
      xcrun simctl io "$device" screenshot "$out/$name.png" > /dev/null 2>&1 || echo "no screenshot of $name"
    done < <(sed -n "$((seen + 1)),${total}p" "$log" | tr -d '\r' | grep -o 'ECHO_SHOT [a-z0-9-]*' | cut -d' ' -f2)
    seen=$total
  fi
  if grep -q ECHO_DONE "$log"; then break; fi
done
kill "$runner" 2> /dev/null || true
xcrun simctl terminate "$device" "$id" || true

tr -d '\r' < "$log" | grep -o 'ECHO_TEST .*' | tee "$out/result.txt" || true
grep -q ECHO_DONE "$log" || { echo "The app did not finish its self-test."; tail -40 "$log"; exit 1; }
twice=$(md5 -q "$out"/*.png | sort | uniq -d | wc -l | tr -d ' ')
[ "$twice" = 0 ] || echo "ECHO_TEST note: $twice picture(s) came late and show the wrong screen" | tee -a "$out/result.txt"
! grep -q 'ECHO_TEST FAIL' "$out/result.txt"
