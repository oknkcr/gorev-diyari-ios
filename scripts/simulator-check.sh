#!/bin/bash
# Katlanan modellerde ekran görüntüsü için ekran seçmek gerektiğinden düz bir iPhone kullanılır.
# Derlenen uygulamayı iPhone simülatöründe açar, ekran görüntüsü alır ve kayıt köprüsünü sınar.
set -euo pipefail
APP=build/Build/Products/Debug-iphonesimulator/App.app
ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")
KEY=CapacitorStorage.gorev-diyari-v1
OUT=ekran; mkdir -p "$OUT"
UDID=$(xcrun simctl list devices available -j | python3 -c '
import json, re, sys
phones = [d for v in json.load(sys.stdin)["devices"].values() for d in v if re.fullmatch(r"iPhone \d+( Pro)?", d["name"])]
print(max(phones, key=lambda d: d["name"])["udid"])')
xcrun simctl bootstatus "$UDID" -b
xcrun simctl install "$UDID" "$APP"

read_save() { xcrun simctl spawn "$UDID" defaults read "$ID" "$KEY"; }
running() { xcrun simctl spawn "$UDID" launchctl list | grep "$ID" >/dev/null; }

echo "1) İlk açılış: oyun kendi kaydını iOS deposuna yazmalı"
xcrun simctl launch "$UDID" "$ID"
sleep 20
xcrun simctl io "$UDID" screenshot "$OUT/1-ilk-acilis.png"
running
read_save | grep '"quests"' >/dev/null

echo "2) localStorage boşken kayıt iOS deposundan geri gelmeli"
xcrun simctl terminate "$UDID" "$ID"
xcrun simctl uninstall "$UDID" "$ID"
xcrun simctl install "$UDID" "$APP"
xcrun simctl spawn "$UDID" defaults write "$ID" "$KEY" -string \
  '{"name":"Simulator","named":1,"xp":700,"gold":1234,"en":8,"quests":[],"owned":[],"eq":{},"mat":{},"jx":{},"sx":{"str":0,"int":0,"end":0,"agi":0},"days":{},"log":[]}'
xcrun simctl launch "$UDID" "$ID"
sleep 12
xcrun simctl io "$UDID" screenshot "$OUT/2-kayit-geri-geldi.png"
running
SAVE=$(read_save)
grep -q '"name":"Simulator"' <<<"$SAVE"
# Oyun kaydı yeniden yazmış olmalı: bu alan yukarıdaki kayıtta yoktu.
grep -q '"enDay"' <<<"$SAVE"
echo "Simülatör testi geçti"
