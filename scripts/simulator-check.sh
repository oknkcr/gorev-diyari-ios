#!/bin/bash
# Derlenen uygulamayı iPhone simülatöründe açar, ekran görüntüsü alır ve kayıt köprüsünü sınar.
set -euo pipefail
APP=build/Build/Products/Debug-iphonesimulator/App.app
ID=$(/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist")
KEY=CapacitorStorage.gorev-diyari-v1
OUT=ekran; mkdir -p "$OUT"
export SIMCTL_CHILD_NSUnbufferedIO=YES # Günlük bekletilmeden yazılsın.
LOG=$PWD/build/uygulama.log
trap '[ $? = 0 ] || { echo "--- Uygulama günlüğü"; cut -c1-600 "$LOG" | tail -150; }' EXIT
# Katlanan modellerde ekran seçmek gerektiği için düz bir iPhone kullanılır.
UDID=$(xcrun simctl list devices available -j | python3 -c '
import json, re, sys
phones = [d for v in json.load(sys.stdin)["devices"].values() for d in v if re.fullmatch(r"iPhone \d+( Pro)?", d["name"])]
print(max(phones, key=lambda d: d["name"])["udid"])')
# Yoğun saatlerde bulut makinesi çok yavaştır ve simctl hiç yanıt vermeyebilir. Bu yüzden her komutun süresi sınırlıdır.
sim() { perl -e 'alarm shift; exec @ARGV' "$@"; } # $1: saniye, kalanı komut
sim 600 xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl install "$UDID" "$APP"

# Uygulamanın ayarları kendi klasöründedir, bu yüzden dosya yoluyla okunur.
prefs() { echo "$(xcrun simctl get_app_container "$UDID" "$ID" data)/Library/Preferences/$ID"; }
read_save() { xcrun simctl spawn "$UDID" defaults read "$(prefs)" "$KEY"; }
# giris-atla: giriş ekranı oyundan önce durur, deneme onu bu ayarla geçer (native.js, enter).
start() { # $1: kayıtta beklenen metin, $2: görüntü adı
  local deneme
  for deneme in 1 2 3; do
    sim 150 xcrun simctl launch --terminate-running-process --stdout="$LOG" --stderr="$LOG" "$UDID" "$ID" -CapacitorStorage.giris-atla 1 && break
    [ "$deneme" != 3 ] || { echo "Simülatör uygulamayı başlatmadı"; exit 1; }
    echo "Simülatör yanıt vermedi, yeniden başlatılıyor"
    sim 120 xcrun simctl shutdown "$UDID" || true
    sim 600 xcrun simctl bootstatus "$UDID" -b >/dev/null
  done
  local found=
  # Bulut simülatörü ilk açılışta çok yavaş olabilir, bu yüzden sabit süre yerine kayıt beklenir.
  for i in $(seq 100); do
    sleep 3
    if read_save 2>/dev/null | grep -F "$1" >/dev/null; then found=$i; break; fi
  done
  sleep 5
  sim 90 xcrun simctl io "$UDID" screenshot "$OUT/$2.png"
  [ -n "$found" ] || { echo "Kayıtta yok: $1"; read_save || true; exit 1; }
  # Panel çentiğin altından başlamalı. Ölçü native.js içindeki installInsets'ten gelir.
  grep -o 'olcu ios=.*' "$LOG" || { echo "Ekran ölçüsü günlükte yok"; exit 1; }
  ! grep -E 'olcu .*panel=0([^0-9.]|$)' "$LOG" >/dev/null || { echo "Panel saatin altında kalıyor"; exit 1; }
  echo "Kayıt yaklaşık $((found * 3)) saniyede göründü"
}

echo "1) İlk açılış: oyun kendi kaydını iOS deposuna yazmalı"
start '"quests"' 1-ilk-acilis

echo "2) localStorage boşken kayıt iOS deposundan geri gelmeli"
xcrun simctl uninstall "$UDID" "$ID"
xcrun simctl install "$UDID" "$APP"
xcrun simctl spawn "$UDID" defaults write "$(prefs)" "$KEY" -string \
  '{"name":"Simulator","named":1,"xp":700,"gold":1234,"en":8,"quests":[],"owned":[],"eq":{},"mat":{},"jx":{},"sx":{"str":0,"int":0,"end":0,"agi":0},"days":{},"log":[]}'
start '"enDay"' 2-kayit-geri-geldi # Yukarıdaki kayıtta yoktu: oyun onu okuyup yeniden yazmış demektir.
read_save | grep -F '"name":"Simulator"' >/dev/null

echo "3) Giriş ekranının görüntüsü"
sim 150 xcrun simctl launch --terminate-running-process "$UDID" "$ID"
sleep 25
sim 90 xcrun simctl io "$UDID" screenshot "$OUT/4-giris.png"
echo "Simülatör testi geçti"
