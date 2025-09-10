# DRS(Dream Radiate System) 

F1のDRS（ドラッグリダクションシステム）を参考に、モーター速度のリミットを解除するシステムです。

ESP32を使用しサーボモーター、LED、そして SPIFFS 上の MP3 を I2S DAC 経由で制御します。
操作は同一ネットワーク上のクライアントから、HTTP エンドポイント（ポート 80）を叩くことで行います。


## 特長

- Wi‑Fi 経由の HTTP API で制御
  |エンドポイント|タスク|
  |-|-|
  |/LED_ON|LED点灯|
  |/LED_OFF|LED消灯|
  |/SERVO1_ON|サーボを指定角度まで順天|
  |/SERVO1_OFF|サーボを指定角度まで後天|
  |/PLAY_SOUND1|音声1を再生|
  |/PLAY_SOUND2|音声2を再生|
- SPIFFS（`data/`）に置いた MP3 を I2S 出力で再生
- サーボモーターを使用した、カスタマイズ可能なうさみみ昇降制御
- 高照度の12vLEDを使用し、視認性の高い発光

## ハードウェア要件

- 開発ボード: Adafruit Feather ESP32（`board = featheresp32`）
- サーボモーター（5V 駆動推奨。電源は別系統 + GND 共通）
- I2S 対応 DAC/アンプ（例: MAX98357A）とスピーカー
- LED + DCDCコンバーター（5v→12v）

### ピンアサイン（デフォルト）

- LED: GPIO 27
- Servo1: GPIO 33
- I2S BCLK: GPIO 26
- I2S LRC (WS): GPIO 25
- I2S DIN (DATA): GPIO 22

配線メモ:
- I2S DAC の BCLK, LRC, DIN を各 GPIO に接続。
- DAC の 3V3/GND を ESP32 に、SPK+/SPK- をスピーカーへ。
- サーボは外部 5V 電源を推奨、GND を ESP32 と共通化。
- LED は GPIO27 → 抵抗 → LED → GND。

## ソフトウェア/ライブラリ

- PlatformIO + Arduino フレームワーク
- 主要ライブラリ（`platformio.ini` より）
  - ESP32Servo（`madhephaestus/ESP32Servo`）
  - ESP8266Audio（`earlephilhower/ESP8266Audio`）の MP3 + I2S + SPIFFS クラスを使用
  - 備考: 依存に `ESPAsyncWebServer` がありますが本実装は `WebServer` を使用

プロジェクト構成（抜粋）:

```
platformio.ini
src/
  main.cpp
data/
  sound.mp3
  transform.mp3
```

## セットアップ

1. リポジトリを VS Code + PlatformIO で開く。
2. 音声ファイルを `data/` に配置（既定ファイル名）
   - `sound.mp3`
   - `transform.mp3`
3. Wi‑Fi 設定を `src/main.cpp` で編集
   - `const char* ssid`, `const char* password`
   - 必要なら固定 IP（初期: `192.168.15.90`）を変更
4. SPIFFS イメージを書き込み（PlatformIO: Upload Filesystem Image）
5. ファームウェアを書き込み（PlatformIO: Upload）
6. シリアルモニタ（115200bps）でログ確認（IP、SPIFFS ファイル一覧、HTTP 起動）

## 使い方（HTTP API）

- ベース URL は ESP32 の IP（例: `http://192.168.15.90`）
- すべて GET。レスポンスは `text/plain`

| エンドポイント | 動作 |
|---|---|
| `/LED_ON` | LED 点灯（GPIO27 HIGH） |
| `/LED_OFF` | LED 消灯（GPIO27 LOW） |
| `/SERVO1_ON` | サーボを 120° に移動 |
| `/SERVO1_OFF` | サーボを 0° に移動 |
| `/PLAY_SOUND1` | `data/sound.mp3` を再生 |
| `/PLAY_SOUND2` | `data/transform.mp3` を再生 |

例（PowerShell/curl）:

```powershell
curl http://192.168.15.90/LED_ON
curl http://192.168.15.90/LED_OFF
curl http://192.168.15.90/SERVO1_ON
curl http://192.168.15.90/SERVO1_OFF
curl http://192.168.15.90/PLAY_SOUND1
curl http://192.168.15.90/PLAY_SOUND2
```

## 実装メモ（`src/main.cpp` 抜粋の要点）

- `SPIFFS.begin(true)` で初期化し、起動時にファイル一覧をシリアル出力
- `AudioOutputI2S` で I2S ピンとゲイン（`SetGain(0.8)`）を設定
- `AudioFileSourceSPIFFS` + `AudioGeneratorMP3` で MP3 再生、`loop()` 駆動
- `playMP3()` は切替時に既存インスタンスを停止・解放してから再生開始
- `WebServer server(80)` で各エンドポイントを登録

## カスタマイズ

- 角度: `SERVO1_ON` の角度（初期 120°）や OFF 角度（0°）を用途に合わせて変更
- 音量: `out->SetGain(0.0〜1.0)`
- 追加サウンド: `data/` に MP3 を足し、`server.on()` で新エンドポイント → `playMP3("/xxx.mp3")`
- DHCP: 固定 IP が不要なら `WiFi.config(...)` を外す

## トラブルシュート

- SPIFFS 初期化失敗:
  - ボード接続、`data/` の書き込み、シリアルログを確認
- Wi‑Fi 未接続/応答なし:
  - SSID/パスワード/固定 IP を再確認し、同一セグメントからアクセス
- 音が出ない:
  - I2S の配線（BCLK/LRC/DIN）、電源/GND、スピーカー/アンプを確認
  - MP3 のビットレートやファイル破損を確認
- サーボ不安定/リセット:
  - 外部 5V 電源、GND 共通、USB 単独駆動は不可
- エンドポイントは返るが動かない:
  - ピン衝突、GPIO25/26/33 の機能、配線を確認

## セキュリティ

- 現状は平文 HTTP・無認証です。家庭内/隔離ネットワークでの運用を推奨し、SSID/パスワードは必ず自身の値へ変更してください。

## ライセンス

本プロジェクトは MIT License の下で公開されています。

## 謝辞

- ESP8266Audio（by Earle F. Philhower, III）
- ESP32Servo（by Kevin Harrington 他）

— この README は `src/main.cpp` と `platformio.ini` に基づいています。実装変更時は本ファイルも更新してください。