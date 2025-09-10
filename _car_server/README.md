## radicon-server

Raspberry Pi を前提とした「ラジコン」制御用サーバーです。クライアントから受け取った指示に応じて以下の機能を提供します。

- 別の HTTP エンドポイントを叩く（デバイス API 呼び出し）
- GPIO に接続されたデバイス（モーター/サーボ/LED 等）を操作
- WebRTC で映像を配信（外部 WebRTC 配信バイナリ momo を起動）

このフォルダーはサーバー側（Node.js）の実装です。GitHub 公開向けのドキュメントとして、環境構築から実行、プロトコル仕様、設定方法をまとめています。


## 主な構成

- `server.mjs`:
  - WebSocket サーバーの初期化/起動（TLS 対応）
  - 制御処理の入口（コントローラ入力や DRS 指示のハンドリング）
  - WebRTC 配信バイナリ（momo）を外部起動
- `__lib/socket_server2.service.js`:
  - WebSocket サーバー実装（既定: 8800/TCP）。TLS 証明書を設定すると WSS 化
  - 受信メッセージの job 種別でルーティング（cast/to_client/other/get_member）
- `domain/control/control.helper.js`:
  - GPIO（pigpio）、I2C（i2c-bus）を用いたデバイス制御ロジック
  - DualShock4 由来のボタン/スティック相当のマップを解釈して出力
- `domain/control/endpoint.helper.js`:
  - デバイス API（例: `http://<device-ip>/LED_ON` 等）を叩くユーティリティ
  - DRS デモ用のシーケンス実装（LED 点灯→サウンド→サーボ 等）
- `__lib/gpio_t2.service.js`:
  - pigpio ラッパー（デジタル出力、PWM、サーボ制御）
- `keys/`:
  - `cert.pem` / `key.pem` を配置（自己署名でも可）


## 要件

- ハードウェア
  - Raspberry Pi 3 以上（GPIO を使用）
  - I2C で接続された Arduino 等（任意、使わない構成も可）
  - Web カメラ等（WebRTC 配信用。momo の対応デバイスに準拠）
- ソフトウェア
  - Node.js 18 以上
  - npm
  - 外部バイナリ: [momo](https://github.com/shiguredo/momo)（WebRTC 送信）
  - OpenSSL（自己署名証明書を作る場合）


## インストール

1) 依存パッケージの導入（Raspberry Pi 上での実行を想定）

```powershell
# ルート: server ディレクトリ
npm install

# i2c を使う場合（package.json に無い場合は個別に導入）
npm install i2c-bus

# zx を使って .mjs を実行するため（未導入なら）
npm install zx --save-dev
```

2) TLS 証明書の準備（WSS で配信する場合）

```powershell
# PowerShell + OpenSSL の例（自己署名）
New-Item -ItemType Directory -Force -Path .\keys | Out-Null
openssl req -x509 -nodes -newkey rsa:2048 -days 365 `
  -keyout .\keys\key.pem -out .\keys\cert.pem `
  -subj "/C=JP/ST=Tokyo/L=Chiyoda/O=Example/OU=Dev/CN=localhost"
```

## 環境変数の設定
`.env` ファイルを作成し、以下の変数を設定します。

```
# WebSocket
KEY=./keys/key.pem
CERT=./keys/cert.pem

# WebRTC (Ayane)
AYANEO_ROOM=your-room-id
AYANEO_SIGNARING_KEY=your-signaling-key

# DRS API
DRS_URL=your-drs-endpoint-url
```

## 実行方法

最小構成（momo を含むフル起動）

```powershell
# Windows でも npx で zx 実行可能
npx zx .\server.mjs
```

Linux/Raspberry Pi では実行権限を付与して直接起動もできます。

```bash
chmod +x server.mjs
./server.mjs
```

既定では:

- WebSocket サーバーがポート `8800` で待受け
- `keys/` に証明書があれば WSS（TLS）で起動、なければ WS
- WebRTC 送信のため momo を起動（Ayame などのシグナリングに接続）


## WebSocket プロトコル

接続直後に以下のメッセージが返ります。

```json
{ "job": "connection", "id": "<ip>:<port>:<random>" }
```

送信側（クライアント→サーバー）の基本形:

```json
{ "job": "cast", "data": { "any": "payload" } }
{ "job": "to_client", "data": { "client": "<socket-id>", "data": { "any": "payload" } } }
{ "job": "other", "data": "{\"task\":\"ctrl\",\"button\":{...}}" }
{ "job": "get_member" }
```

重要: `job: "other"` の `data` は JSON 文字列として送ってください（サーバー側で `JSON.parse` されます）。

制御関連で受け付ける `task`:

- `ctrl`: コントローラ入力（下記 ButtonMap）
- `drs` : DRS シーケンスを発動（10 秒間のクールダウンあり）
- `reset`: DRS 状態をリセット

ButtonMap の例（抜粋）:

```json
{
  "up": false,
  "down": false,
  "left": false,
  "right": false,
  "left_stick_x": 0,
  "left_stick_y": 0,
  "right_stick_x": 0,
  "right_stick_y": 0,
  "left_axes": 1,
  "right_axes": 1
}
```


## GPIO / I2C / サーボ

- pigpio を使用（Raspberry Pi 必須）。出力ピン例:
  - モーター/デジタル: 16（UP）, 20（DOWN）
  - サーボ（ハンドル）: 17（`servoWrite`、デフォルト 850us、左 550us / 右 1150us）
- I2C（`i2c-bus`）
  - バス: 1, アドレス: 0x08（Arduino 想定）
  - 2 バイトで送信（ハイ/ロー）。右トリガー/左トリガーで値とトグルを切替

電源・安全に注意して配線してください。PWM/サーボの値は実機に合わせて調整してください。


## デバイス API 連携（HTTP）

- ベース URL: `domain/control/endpoint.helper.js` の `BASE_URL`
- マッピング例:
  - `LED_ON`, `LED_OFF`
  - `SERVO1_ON`, `SERVO1_OFF`
  - `PLAY_SOUND1`, `PLAY_SOUND2`, `STOP_SOUND`

DRS デモ（`drsControl()`）は上記を順次呼び出します。ご自身のデバイス API に合わせてパスやベース URL を変更してください。


## WebRTC 配信（momo + Ayame）

- `server.mjs` の末尾で momo を起動しています。
- シグナリング URL / ルーム ID / キーは公開鍵情報を含むため、必ず自身の値に置き換えてください（`.env` 化推奨）。
- momo の導入・オプションは公式ドキュメントを参照してください。


## セキュリティ / 公開時の注意

- 署名鍵やシグナリングキーをリポジトリに含めないでください。
- 公開リポジトリでは `.env` や `keys/` を `.gitignore` で除外してください。
- 既定のポートや API パスは環境に応じて変更し、不要なエンドポイントは無効化してください。


## トラブルシュート

- pigpio が動かない: Raspberry Pi 上で Node を実行し、実行ユーザーに適切な権限があるか確認。
- `i2c-bus` エラー: I2C が有効化されているか（`raspi-config`）、配線/アドレスを確認。
- WSS に繋がらない: `keys/` の証明書とサーバー名一致（CN/SAN）を確認。自己署名の場合はクライアント側で信頼設定が必要です。
- momo が起動しない: バイナリのパスと引数、依存パッケージ（v4l2 等）を確認。


## ライセンス

ISC License（`package.json` 準拠）


## 貢献

Issue/Pull Request を歓迎します。ハードウェア構成や利用環境の差異が大きいため、再現手順・環境情報の記載にご協力ください。


---
