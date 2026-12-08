#!/bin/zsh
set -euo pipefail

SITE="${0:A:h:h}"
APP_PROJECT="${APP_PROJECT:-$HOME/Desktop/Hoopers}"
DEVICE="${DEVICE:-iPhone 17}"
BUNDLE="com.rimbookapp.rimbook"
WORK="$(mktemp -d)"

if [[ "$DEVICE" =~ ^[0-9A-Fa-f-]{36}$ ]]; then DESTINATION="id=$DEVICE"; else DESTINATION="name=$DEVICE"; fi
xcrun simctl boot "$DEVICE" 2>/dev/null || true
xcrun simctl bootstatus "$DEVICE" -b >/dev/null
xcodebuild -project "$APP_PROJECT/Hoopers.xcodeproj" -scheme Hoopers \
  -destination "platform=iOS Simulator,$DESTINATION" -derivedDataPath "$WORK/build" build >/dev/null
xcrun simctl install "$DEVICE" "$WORK/build/Build/Products/Debug-iphonesimulator/Hoopers.app"
xcrun simctl ui "$DEVICE" appearance light

capture() {
  local name="$1"; shift
  xcrun simctl terminate "$DEVICE" "$BUNDLE" 2>/dev/null || true
  xcrun simctl launch "$DEVICE" "$BUNDLE" -openSampleGame "$@" >/dev/null
  /bin/sleep 5
  xcrun simctl io "$DEVICE" screenshot "$WORK/$name.png" >/dev/null 2>&1
  local width
  width=$(sips -g pixelWidth "$WORK/$name.png" | awk '/pixelWidth/ {print $2}')
  local height
  height=$(sips -g pixelHeight "$WORK/$name.png" | awk '/pixelHeight/ {print $2}')
  if (( height > width )); then
    echo "The simulator is in portrait. Rotate it to landscape (Device > Rotate Left) and run again." >&2
    exit 1
  fi
}

step=0
for state in "" selected zone actionMenu assistBy afterPlay; do
  step=$((step + 1))
  if [[ -z "$state" ]]; then capture "frame-$step"; else capture "frame-$step" -liveState "$state"; fi
  sips -Z 1400 "$WORK/frame-$step.png" --out "$WORK/small-$step.png" >/dev/null
  cwebp -quiet -q 78 -m 6 "$WORK/small-$step.png" -o "$SITE/images/sequence-0$step.webp"
done

capture box -liveState statsBoxScore
sips -Z 1200 "$WORK/box.png" --out "$SITE/images/box-score.png" >/dev/null
capture chart -liveState statsShotChart
sips -Z 1200 "$WORK/chart.png" --out "$SITE/images/shot-chart.png" >/dev/null
sips -Z 1200 "$WORK/frame-6.png" --out "$SITE/images/live-game.png" >/dev/null

xcrun simctl terminate "$DEVICE" "$BUNDLE" 2>/dev/null || true
rm -rf "$WORK"
echo "Updated $SITE/images"
