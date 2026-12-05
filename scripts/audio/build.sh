#!/usr/bin/env bash
# Builds public/audio/ for the play app: Starchasers' own music and sounds (Nero's, synthesised in house, see
# rectornero/starchasers LICENSES.md SC-201/SC-202) plus the card sounds made by card_sfx.py.
# Usage: scripts/audio/build.sh /path/to/starchasers
set -euo pipefail
SC=${1:?path to a starchasers checkout}
OUT=public/audio
TMP=$(mktemp -d)
mkdir -p "$OUT"
python3 -I scripts/audio/card_sfx.py "$TMP"

# music: Mid warmth (_e1, Nero's 6 Nov pick), 96 kbps stereo
music() { ffmpeg -v error -y -i "$SC/assets/music/$1.ogg" -c:a libmp3lame -b:a 96k -ar 44100 "$OUT/$2.mp3"; }
music music_lantern_e1 menu
music music_duel_e1 table
music music_showdown_e1 tense

# sounds: mono 80 kbps, peaks at -1 dBFS; optional trim (seconds) with a short fade
sfx() { # src out [trim]
  local af="aresample=44100"
  if [ -n "${3:-}" ]; then af="atrim=0:$3,afade=t=out:st=$(echo "$3 - 0.25" | bc | sed "s|^\.|0.|"):d=0.25,$af"; fi
  ffmpeg -v error -y -i "$1" -af "$af" -ac 1 -c:a libmp3lame -b:a 80k "$TMP/x.mp3"
  local peak; peak=$(ffmpeg -hide_banner -i "$TMP/x.mp3" -af volumedetect -f null - 2>&1 | sed -n 's/.*max_volume: \(-*[0-9.]*\) dB/\1/p')
  ffmpeg -v error -y -i "$1" -af "$af,volume=$(echo "-1 - $peak" | bc | sed "s|^\.|0.|;s|^-\.|-0.|")dB" -ac 1 -c:a libmp3lame -b:a 80k "$OUT/$2.mp3"
}
S="$SC/assets/sfx"
for n in card_draw card_play card_flip chant_1 chant_2 chant_3 essence value; do sfx "$TMP/$n.wav" "$n"; done
sfx "$S/ui_click.wav" click
sfx "$S/b_turn.wav" turn
sfx "$S/b_engage.wav" fight 1.4
sfx "$S/heartbeat.wav" mark_heart
sfx "$S/fx_hit_shadow.wav" mark_eclipse
sfx "$S/fx_spark_zap.wav" mark_surge 1.0
sfx "$S/b_guard.wav" mark_shield
sfx "$S/b_hit_heavy.wav" fight_win
sfx "$S/b_down.wav" told
sfx "$S/miss.wav" tie
sfx "$S/b_charge.wav" dare
sfx "$S/fx_ult_impact.wav" heart
sfx "$S/levelup.wav" awaken
sfx "$S/fanfare5_e1.wav" victory
sfx "$S/b_lose.wav" defeat
rm -rf "$TMP"
du -sh "$OUT"
