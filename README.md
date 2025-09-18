# Wi-Fi RADICON


![Project全体像](files/RADICONコンポーネントズ.drawio.png)

ブラウザ＋ゲームコントローラから、Wi‑Fi経由でラジコンを操作。オンボード映像、スマホのVR風表示、DRS、タイム計測までを含む“複合プロジェクト”です。


## 主要機能
- DualShock コントローラを Bluetooth／WebHID で接続
- ブラウザから Wi‑Fi 経由でラジコンを操作
- オンボード映像をストリーミング表示
- スマートフォン向けの簡易 VR 表示とヘッドトラッキング制御
- DRS（ドリームラジアンスシステム）で一時的に加速リミッターを解除
- スタート・ゴールゲートでタイム計測（ラップ計測）

## 実機イメージ
- ラジコン車体
  
  ![car](files/ラジコン_車体.JPEG)

- コントロール画面（映像ストリーミング）
  
  ![control_move](files/ラジコン_CAM_GIF.gif)

- VR 表示（スマホ向け）
  
  ![vr_move](files/ラジコン_VR_GIF.gif)

- DRS 機能（ヘッドキャップ）
  
  ![DRS](_drs_head_cap/files/うさみみDRS_GIF.gif)

- タイム計測ゲート
  
  ![time](files/レースゲート_全景.JPEG)

## サブプロジェクトと対応する構成要素（どれが何を担当するか）
- ラジコン本体（Raspberry Pi/Arduino まわり）
  - `_car_server/`：Raspberry Pi 側の制御サーバーと映像ストリーミング（HTTPS/WebSocket など）
    - 解説: `_car_server/README.md`
  - `_mortor_bridge/`：モータードライバへ指令を出す Arduino スケッチ
    - 解説: `_mortor_bridge/README.md`

- コントロール画面（Web UI、ヘッドトラッキング、DRS用シャウト）
  - `_control_center/`：ブラウザで操作するフロントエンド（Next.js/Tailwind 等）
    - 解説: `_control_center/README.md`

- うさみみ／DRS
  - `_drs_head_cap/`：DRS トリガー用デバイス（PlatformIO）
    - 解説: `_drs_head_cap/README.md`

- タイム計測ゲート
  - `_time_counter/`：スタート・ゴールゲートでのラップ計測（PlatformIO）
    - 解説: `_time_counter/README.md`

- 共有アセット
  - `files/`：3D データ（STL）、図面（SVG/PNG）、配線図などの設計資料

## 参照先
- 環境構築や起動手順は、各フォルダ直下の README を参照してください。
  - `_control_center/README.md`（操作 UI）
  - `_car_server/README.md`（Raspberry Pi サーバー）
  - `_mortor_bridge/README.md`（モーターブリッジ Arduino）
  - `_drs_head_cap/README.md`（ヘッドキャップ/DRS）
  - `_time_counter/README.md`（タイムゲート）

---

補足：本リポジトリは複数プロジェクトの集合体です。まず全体像と対応関係を把握し、目的のコンポーネントの README に沿ってセットアップを進めてください。


