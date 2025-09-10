## Controll Center (Next.js + WebBluetooth/WebRTC/WebSocket/DeviceMotion)

ブラウザだけでゲームコントローラー連携、Webカメラ映像のWebRTC配信、リアルタイムデータのWebSocket送信、端末の加速度/ジャイロによる疑似VR体験を提供する Next.js アプリケーションです。

主に以下をカバーします。
- WebBluetooth/WebHID によるゲームコントローラー入力取得（DualSense/DS4 など）
- Ayame signaling を利用した WebRTC によるカメラ映像の表示
- Socket.IO を用いた API サーバーへのリアルタイム送受信
- DeviceMotion/DeviceOrientation による加速度・姿勢の取得と XR 風体験


## 目次

- プロジェクトの概要
- 機能一覧
- 技術スタック / 依存パッケージ
- 動作要件（対応ブラウザ/OS など）
- セットアップ（設定ファイル・証明書）
- ビルド・起動手順
- 使い方（各機能）
- ディレクトリ構成
- よくある質問 / トラブルシュート
- セキュリティ・注意事項
- ライセンス


## プロジェクトの概要

本プロジェクトは Next.js(App Router) をベースに、フロントエンドのみで以下のインタラクティブ機能を実現します。

- コントローラ入力の取得とビジュアライズ
- WebRTC を利用した Web カメラの映像表示
- WebSocket によるコントロール/テレメトリのリアルタイム通信
- スマホの加速度/ジャイロを用いた疑似 VR/視点制御

研究・デモ用途に最適で、IoT/ロボティクス/遠隔操作 UI の出発点としても活用できます。


## 機能一覧

- ゲームコントローラー連携
	- WebBluetooth/WebHID による接続、各種ボタン/スティック入力の取得
	- DualSense/DS4 を想定（ブラウザ/OSの制約あり）
- 映像表示（WebRTC）
	- Ayame Labo のシグナリングを使用
	- 映像/音声の有効化、コーデック/Simulcast 設定
- リアルタイム通信（WebSocket）
	- Socket.IO による API サーバーとの双方向通信
	- コントロールデータやセンサ値の送受信
- 疑似VR/姿勢取得
	- DeviceMotion/DeviceOrientation による姿勢・加速度取得
	- three.js / WebXR polyfill を活用した表示（XR 風体験）


## 技術スタック / 依存パッケージ

主要ライブラリ（抜粋）：
- Next.js 15 / React 19 / TypeScript / App Router
- Redux Toolkit / React Redux / redux-saga
- Socket.IO / socket.io-client
- @open-ayame/ayame-web-sdk（WebRTC シグナリング）
- three / webxr-polyfill
- Tailwind CSS
- WebHID / webhid-ds4, dualsense-ts（対応デバイスはブラウザ依存）

依存関係の詳細は `package.json` を参照してください。


## 動作要件

- Node.js: 18 以上（推奨: 20 LTS）
- 対応ブラウザ（機能により異なります）
	- WebBluetooth/WebHID: Chrome 系（デスクトップ）を推奨。OS・Bluetooth アダプタの制約あり
	- DeviceMotion: モバイル端末での権限付与が必要（iOS はユーザー操作で許可ポップアップが出ます）
	- WebRTC: 主要ブラウザで動作、カメラ/マイク権限が必要
- HTTPS 環境（セキュアコンテキスト）
	- WebBluetooth や一部センサー API は HTTPS でのみ動作します
	- 開発時は `next dev` の HTTPS オプションを利用します（自己署名証明書の警告を許可してください）


## セットアップ（設定ファイル・証明書）

1) リポジトリの取得と依存インストール（任意・例）

```powershell
# 任意: 例としてクローン
git clone <このリポジトリURL>
cd controll_center

# 依存関係のインストール
npm ci  # または npm install
```

2) 設定ファイル

- `config_org.ts` を参考に、機密値や接続先を `config.ts` に設定してください。
	- WebSocket: API サーバーのベース URL
	- DRSApiUrl: DRS（外部API）のベース URL
	- Ayame（WebRTC シグナリング）
		- `SIGNALING_URL`, `SIGNALING_KEY`, `ROOM_ID_PREFIX`, `ROOM_NAME` 等
	- Bluetooth UUID
		- `SERVICE_UUID`, `CHARACTERISTIC_UUID`
- 公開リポジトリでは秘密情報を含めないよう注意してください。

3) 開発用 HTTPS 証明書（任意）

- `certificates/localhost.pem`, `certificates/localhost-key.pem` が同梱されています。
- ブラウザで初回アクセス時に「安全でない/自己署名」警告が出る場合は、一時的に許可してください（開発用）。
- カスタム証明書の指定方法は環境により異なるため、必要に応じて各自の環境に合わせて設定してください。


## ビルド・起動手順

スクリプト（`package.json`）

- `npm run dev`  開発サーバー起動（Turbopack / 実験的 HTTPS）
- `npm run build` 本番ビルド
- `npm run start` 本番サーバー起動
- `npm run lint`  Lint 実行

開発起動（任意・例）

```powershell
npm run dev
```

ビルド/本番起動（任意・例）

```powershell
npm run build
npm run start
```

起動後、HTTPS の URL（例: https://localhost:3000）にアクセスしてください。


## 使い方（各機能）

以下は一般的な流れです。実際の UI ラベルや画面構成は変更される可能性があります。

1) WebRTC 映像表示
- 事前に `config.ts` の Ayame 設定を行います
- 画面上の接続ボタン等からシグナリングに接続し、カメラ/マイク権限を許可します
- 受信側・送信側の役割に従って接続すると映像が表示されます

2) ゲームコントローラー接続（WebBluetooth/WebHID）
- Chrome（デスクトップ）で HTTPS ページを開きます
- 画面の「Connect」等のボタンからデバイス選択ダイアログを開き、対象コントローラーを選択
- 接続後、スティック/ボタンの入力が UI に反映されます

3) WebSocket 通信
- `config.ts` の `WebSocket` が到達可能な API サーバーを別途起動してください（本リポジトリには API サーバーは含まれません）
- 画面から接続を行うと、コントロール/センサーデータがリアルタイムに送受信されます

4) DeviceMotion / 疑似VR
- 対応端末（スマホ）で HTTPS ページを開きます
- ページ上の許可ボタンやユーザー操作によりセンサーアクセスを許可します
- デバイスの向き・加速度に応じて表示やカメラ視点が変化します


## ディレクトリ構成（抜粋）

```
app/                  # Next.js App Router エントリ
	(components)/       # UI コンポーネント（controller, drs, xr 等）
src/
	__lib/              # 各種サービス（bluetooth, webrtc, ayame, socket 等）
	domain/             # ドメイン層（Cam/Control/DRS）
	_store/             # Redux ストア/リデューサ/タスク
public/               # 静的アセット（例: test.mp4）
certificates/         # 開発用自己署名証明書（任意）
config.ts             # 実際の設定（機密値に注意）
config_org.ts         # 設定のテンプレート
```


## よくある質問 / トラブルシュート

- ブラウザで Bluetooth デバイスが見つからない
	- HTTPS でアクセスしているか、Chrome（デスクトップ）を使用しているか確認
	- OS 側の Bluetooth が有効か、デバイスがペアリング可能状態か確認
- DeviceMotion の許可ダイアログが出ない/動かない（iOS）
	- 画面の操作（クリック/タップ）後でないと許可が出ない場合があります
	- 設定 > Safari > モーションと画面の向きのアクセスが許可されているか確認
- WebRTC 映像が表示されない
	- シグナリング設定（URL/KEY/Room）を見直す
	- カメラ/マイク権限を許可し、他アプリで専有されていないか確認
- WebSocket に接続できない
	- `config.ts` の `WebSocket` が正しく、CORS/証明書設定が適切か確認
	- API サーバーが起動しているか確認


## セキュリティ・注意事項

- `config.ts` にキーや接続先を直書きする構成です。公開時は機密情報をコミットしないでください。
- 必要に応じて `.env` などへの移行をご検討ください（Next.js の環境変数機構）。
- 開発用の自己署名証明書は本番で使用しないでください。


## ライセンス

このリポジトリのライセンスは未指定です。公開ポリシーに応じて LICENSE を追加してください（例: MIT）。


## 謝辞

- Ayame Labo（@open-ayame/ayame-web-sdk）および各 OSS コミュニティに感謝します。


---

貢献や不具合報告は Issue/Pull Request でお知らせください。楽しんでお使いください！
