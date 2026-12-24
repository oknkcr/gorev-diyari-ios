#!/bin/bash
# Derlenen uygulamayı iPhone simülatöründe açar, ekran görüntüsü alır ve kayıt köprüsünü sınar.
set -euo pipefail
APP=build/Build/Products/Debug-iphonesimulator/App.app
ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")
KEY=CapacitorStorage.gorev-diyari-v1
OUT=ekran; mkdir -p "$OUT"
export SIMCTL_CHILD_NSUnbufferedIO=YES SIMCTL_CHILD_OS_ACTIVITY_DT_MODE=YES # Günlük bekletilmeden yazılsın.
LOG=$PWD/build/uygulama.log
trap '[ $? = 0 ] || { echo "--- Uygulama günlüğü"; cut -c1-600 "$LOG" | tail -150; }' EXIT
# Katlanan modellerde ekran seçmek gerektiği için düz bir iPhone kullanılır.
UDID=$(xcrun simctl list devices available -j | python3 -c '
import json, re, sys
phones = [d for v in json.load(sys.stdin)["devices"].values() for d in v if re.fullmatch(r"iPhone \d+( Pro)?", d["name"])]
print(max(phones, key=lambda d: d["name"])["udid"])')
xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl install "$UDID" "$APP"

# Uygulamanın ayarları kendi klasöründedir, bu yüzden dosya yoluyla okunur.
prefs() { echo "$(xcrun simctl get_app_container "$UDID" "$ID" data)/Library/Preferences/$ID"; }
read_save() { xcrun simctl spawn "$UDID" defaults read "$(prefs)" "$KEY"; }
start() { # $1: bekleme süresi, $2: görüntü adı
  xcrun simctl launch --stdout="$LOG" --stderr="$LOG" "$UDID" "$ID"
  sleep "$1"
  xcrun simctl io "$UDID" screenshot "$OUT/$2.png"
  xcrun simctl spawn "$UDID" launchctl list | grep "$ID" >/dev/null || { echo "Uygulama kapanmış"; exit 1; }
}
expect() { # $1: aranan metin
  local save; save=$(read_save) || { echo "Kayıt okunamadı"; xcrun simctl spawn "$UDID" defaults read "$(prefs)" || true; exit 1; }
  grep -F "$1" <<<"$save" >/dev/null || { echo "Kayıtta yok: $1"; echo "$save"; exit 1; }
}

echo "1) İlk açılış: oyun kendi kaydını iOS deposuna yazmalı"
start 20 1-ilk-acilis
expect '"quests"'

echo "2) localStorage boşken kayıt iOS deposundan geri gelmeli"
xcrun simctl uninstall "$UDID" "$ID"
xcrun simctl install "$UDID" "$APP"
xcrun simctl spawn "$UDID" defaults write "$(prefs)" "$KEY" -string \
  '{"name":"Simulator","named":1,"xp":700,"gold":1234,"en":8,"quests":[],"owned":[],"eq":{},"mat":{},"jx":{},"sx":{"str":0,"int":0,"end":0,"agi":0},"days":{},"log":[]}'
start 15 2-kayit-geri-geldi
expect '"name":"Simulator"'
expect '"enDay"' # Yukarıdaki kayıtta yoktu: oyun kaydı okuyup yeniden yazmış demektir.
echo "Simülatör testi geçti"
