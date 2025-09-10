# DCモーター制御ブリッジ

Arduino Nano (ATmega328) を使用したI2C通信によるモーター制御ブリッジシステムです。
I2Cスレーブとして動作し、受信した2バイトデータに基づいてDCモーターの制御を行います。

## 機能

- I2C通信による外部デバイスからのモーター制御
- 双方向モーター制御（正転・逆転）
- PWM制御による速度調整
- 通信タイムアウト時の自動停止機能
- シリアルモニターによるデバッグ出力

## ハードウェア要件

- Arduino Nano (ATmega328)
- DCモーター（2個のピン制御）
- I2Cマスターデバイス

## 回路接続

### Arduino Nano (ATmega328)
- A4 (SDA) → I2C データライン (I2C通信用)
- A5 (SCL) → I2C クロックライン (I2C通信用)
- D5 → モーター制御PIN2 (逆転制御用PWM出力)
- D6 → モーター制御PIN1 (正転制御用PWM出力)



## 使用ライブラリ

### 標準ライブラリ
- `Arduino.h` - Arduino基本機能
- `Wire.h` - I2C通信ライブラリ

### PlatformIO設定
- **プラットフォーム**: `atmelavr`
- **ボード**: `nanoatmega328`
- **フレームワーク**: `arduino`

## ビルド方法

### 前提条件
1. [PlatformIO](https://platformio.org/) のインストール
2. VS Code + PlatformIO IDE 拡張機能（推奨）

### ビルド手順

```bash
# プロジェクトディレクトリに移動
cd /path/to/dosuway_server/_mortor_bridge

# ビルド実行
pio run

# ビルド＋アップロード
pio run --target upload
```

### VS Codeでのビルド
1. プロジェクトフォルダをVS Codeで開く
2. PlatformIO アイコンをクリック
3. "Build" ボタンをクリック

## アップロード・実行方法

### シリアル接続でのアップロード
```bash
# 自動ポート検出でアップロード
pio run --target upload

# 特定ポートを指定してアップロード（例：COM3）
pio run --target upload --upload-port COM3
```

### VS Codeでのアップロード
1. PlatformIO パネルを開く
2. "Upload" ボタンをクリック
3. または "Upload and Monitor" でアップロード後にシリアルモニターを開始

## シリアルモニターの確認方法

### PlatformIO CLI
```bash
# シリアルモニター開始
pio device monitor

# 特定ポートとボーレートを指定
pio device monitor -p COM3 -b 115200
```

### VS Code
1. PlatformIO パネルの "Monitor" をクリック
2. またはコマンドパレット（Ctrl+Shift+P）から "PlatformIO: Serial Monitor" を実行

### モニター出力例
```
Received I2C Around: 100
Received I2C Reverse: 75
Received I2C Around: 0
```

## I2C通信プロトコル

### スレーブアドレス
- **アドレス**: `0x08`

### データフォーマット
2バイトのデータを送信します：

| データ値 | 動作 | 説明 |
|----------|------|------|
| 0-255 | 正転 | D6ピンにPWM出力、D5は0 |
| 256-510 | 逆転 | D5ピンに(値-255)でPWM出力、D6は0 |
| その他 | 停止 | 両ピンとも0 |

### 送信例（Arduino Uno等からの制御）
```cpp
#include <Wire.h>

void setup() {
  Wire.begin(); // マスターとして初期化
}

void sendMotorCommand(int value) {
  Wire.beginTransmission(0x08); // スレーブアドレス
  Wire.write(value >> 8);       // 上位バイト
  Wire.write(value & 0xFF);     // 下位バイト
  Wire.endTransmission();
}

void loop() {
  sendMotorCommand(100);  // 正転 PWM=100
  delay(2000);
  sendMotorCommand(356);  // 逆転 PWM=101 (356-255=101)
  delay(2000);
  sendMotorCommand(0);    // 停止
  delay(1000);
}
```

## 設定・調整項目

### main.cpp での設定値

```cpp
const int pwm_max = 150;        // PWM最大値（0-255）
const int FADE_TIME_MS = 200;   // モーター減速時間（ミリ秒）
```

### ピン設定の変更
```cpp
#define D6 6  // モーター制御PIN1（正転）
#define D5 5  // モーター制御PIN2（逆転）
```

### I2Cアドレスの変更
```cpp
Wire.begin(0x08);  // スレーブアドレスを変更
```

### タイムアウト設定
```cpp
if (millis() - lastReceived > 100 && pwm > 0) {
    // 100ms以上通信がない場合に停止
    // この値を調整してタイムアウト時間を変更
}
```

## トラブルシューティング

### よくある問題

1. **I2C通信ができない**
   - ケーブル接続を確認（SDA、SCL、GND）
   - プルアップ抵抗の確認（4.7kΩ推奨）
   - スレーブアドレスの確認

2. **モーターが動かない**
   - 電源供給の確認
   - ピン接続の確認
   - PWM値の確認（シリアルモニターで確認）

3. **アップロードできない**
   - USBケーブルの確認
   - ポート設定の確認
   - ドライバーのインストール確認

### デバッグ方法
1. シリアルモニター（115200 baud）でログを確認
2. 受信データと出力PWM値を確認
3. I2Cマスター側のデータ送信を確認

## ライセンス

本プロジェクトは MIT License の下で公開されています。

## 貢献

バグ報告や改善提案は Issue または Pull Request でお願いします。

---

**開発環境**: PlatformIO + VS Code  
**対象ハードウェア**: Arduino Nano (ATmega328)  
**通信方式**: I2C (TWI)
