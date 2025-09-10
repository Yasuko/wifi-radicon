// filepath: c:\Users\ton_m\project\dosuway_server\_time_counter\src\main.cpp
// ESP32で超音波センサー(HC-SR04など)を使用して通過時間計測
#include <Arduino.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// OLED ディスプレイの設定
#define SCREEN_WIDTH 128 // OLED display width, in pixels
#define SCREEN_HEIGHT 64 // OLED display height, in pixels
#define OLED_RESET     -1 // Reset pin # (or -1 if sharing Arduino reset pin)
#define SCREEN_ADDRESS 0x3C // See datasheet for Address; 0x3D for 128x64, 0x3C for 128x32

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// ピン定義
const int trigPin1 = 32;   // 超音波センサー1のTrigピン
const int echoPin1 = 33;  // 超音波センサー1のEchoピン
const int trigPin2 = 26;  // 超音波センサー2のTrigピン
const int echoPin2 = 27;  // 超音波センサー2のEchoピン
const int resetPin = 12;   // リセットスイッチピン

// 音速の定義（気温25℃の時: 約340m/s = 34000cm/s）
const float SOUND_SPEED = 0.034; // cm/μs

// 変数定義
float duration1;  // 超音波の往復時間（センサー1）
float duration2;  // 超音波の往復時間（センサー2）

float distance1;  // 計算された距離（センサー1）
float distance2;  // 計算された距離（センサー2）

bool near1 = false;  // 検出フラグ（センサー1用）
bool near2 = false;  // 検出フラグ（センサー2用）

const int NEAR_DISTANCE = 10;    // 近接検出距離の閾値(cm)
const float SENSOR_DISTANCE = 100.0; // センサー1と2の間の距離(cm)、実際の設置距離に合わせて調整してください
unsigned long startTime = 0;     // タイマー開始時間
unsigned long endTime = 0;       // タイマー終了時間
bool timerRunning = false;       // タイマー実行中フラグ

// 表示用変数
float lastSpeedKmH = 0.0;        // 最後に計測した速度（km/h）
float lastElapsedSeconds = 0.0;  // 最後に計測した時間（秒）
unsigned long lastDisplayUpdate = 0; // 最後にディスプレイを更新した時間

// リセットスイッチ用変数
bool resetPressed = false;       // リセットスイッチの状態
bool prevResetState = HIGH;      // 前回のリセットスイッチの状態（プルアップ）

// ディスプレイ初期化関数
void initDisplay() {
  // SSD1306_SWITCHCAPVCC = generate display voltage from 3.3V internally
  if(!display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS)) {
    Serial.println("SSD1306 allocation failed");
    for(;;); // Don't proceed, loop forever
  }
  
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0,0);
  display.println("Time Counter");
  display.println("Ready...");
  display.display();
  delay(2000);
}

// 表示リセット関数
void resetDisplay() {
  // 変数をリセット
  lastSpeedKmH = 0.0;
  lastElapsedSeconds = 0.0;
  timerRunning = false;
  near1 = false;
  near2 = false;
  startTime = 0;
  endTime = 0;
  
  // ディスプレイをクリア
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
  display.setCursor(0,0);
  display.println("Display Reset");
  display.println("Ready...");
  display.display();
  delay(1000);
  
  Serial.println("表示リセット完了");
}

// ディスプレイ更新関数
void updateDisplay() {
  display.clearDisplay();
  
  // 上段：タイム表示
  display.setTextSize(2);
  display.setCursor(15, 10);
  
  if (timerRunning) {
    unsigned long currentTime = millis();
    unsigned long elapsedTime = currentTime - startTime;
    float elapsedSeconds = elapsedTime / 1000.0;
    
    display.printf("%.1fs", elapsedSeconds);
  } else if (lastElapsedSeconds > 0) {
    // 計測完了後は最後の計測時間を表示
    display.printf("%.1fs", lastElapsedSeconds);
  } else {
    display.print("-.--s");
  }
  
  // 下段：速度表示
  display.setTextSize(1);
  display.setCursor(10, 45);
  
  if (lastSpeedKmH > 0) {
    display.printf("Speed: %.1f km/h", lastSpeedKmH);
  } else {
    display.print("Speed: -- km/h");
  }
  
  display.display();
}

void setup() {
  // シリアル通信の開始（ボーレート: 115200）
  Serial.begin(115200);
  
  // I2C初期化
  Wire.begin();
  
  // ディスプレイ初期化
  initDisplay();
  
  // ピンモードの設定
  pinMode(trigPin1, OUTPUT);
  pinMode(echoPin1, INPUT);
  pinMode(trigPin2, OUTPUT);
  pinMode(echoPin2, INPUT);
  pinMode(resetPin, INPUT_PULLUP);  // リセットスイッチ（プルアップ）
  
  // 初期メッセージ
  Serial.println("ESP32 超音波センサー通過時間・速度計測プログラム");
  Serial.println("-----------------------------------");
  Serial.println("センサー1を通過: タイマースタート");
  Serial.println("センサー2を通過: タイマーストップ");
  Serial.println("GPIO12スイッチ: 表示リセット");
  Serial.print("センサー間距離: ");
  Serial.print(SENSOR_DISTANCE);
  Serial.println(" cm");
  Serial.println("-----------------------------------");
  delay(1000);
}

void loop() {
  // センサー1の測定
  // Trigピンをクリア（LOW）にする
  digitalWrite(trigPin1, LOW);
  delayMicroseconds(2);
  
  // Trigピンを10μs間だけHIGHに設定して超音波を発信
  digitalWrite(trigPin1, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin1, LOW);
  
  // Echoピンから超音波の往復時間を読み取る
  duration1 = pulseIn(echoPin1, HIGH);
  
  // センサー2の測定
  digitalWrite(trigPin2, LOW);
  delayMicroseconds(2);
  
  digitalWrite(trigPin2, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin2, LOW);
  
  // Echoピンから超音波の往復時間を読み取る
  duration2 = pulseIn(echoPin2, HIGH);
  // 距離を計算（往復時間から片道の時間を計算し、音速をかける）
  distance1 = duration1 * SOUND_SPEED / 2;
  distance2 = duration2 * SOUND_SPEED / 2;

  // 現在の時間を取得
  unsigned long currentTime = millis();

  // リセットスイッチの状態確認
  bool currentResetState = digitalRead(resetPin);
  
  // スイッチが押された（HIGHからLOWに変化）場合
  if (prevResetState == HIGH && currentResetState == LOW) {
    resetDisplay();
  }
  
  // 前回の状態を保存
  prevResetState = currentResetState;

  // センサー1の検出処理（タイマースタート）
  if (distance1 < NEAR_DISTANCE && !near1 && !timerRunning) {
    // 検出フラグをtrueに設定
    near1 = true;
    
    // タイマースタート
    startTime = currentTime;
    timerRunning = true;
    
    // シリアル出力
    Serial.print("センサー1 通過検出！ 距離: ");
    Serial.print(distance1);
    Serial.println(" cm");
    Serial.println("タイマー開始");
  } 
  else if (distance1 >= NEAR_DISTANCE && near1) {
    // 検出フラグをfalseに戻す
    near1 = false;
  }

  // センサー2の検出処理（タイマーストップ）
  if (distance2 < NEAR_DISTANCE && !near2 && timerRunning) {
    // 検出フラグをtrueに設定
    near2 = true;
    
    // タイマーストップ
    endTime = currentTime;
    timerRunning = false;
      // 経過時間を計算（ミリ秒）
    unsigned long elapsedTime = endTime - startTime;
    float elapsedSeconds = elapsedTime / 1000.0;
    
    // 速度を計算（cm/s, km/h）
    float speedCmS = SENSOR_DISTANCE / elapsedSeconds;  // cm/s
    float speedKmH = speedCmS * 0.036;  // km/h (cm/s * 3600 / 100000)
    
    // シリアル出力
    Serial.print("センサー2 通過検出！ 距離: ");
    Serial.print(distance2);
    Serial.println(" cm");
    Serial.print("計測時間: ");
    Serial.print(elapsedTime);
    Serial.print(" ms = ");
    Serial.print(elapsedSeconds, 3);  // 小数点以下3桁まで表示
    Serial.println(" 秒");
    
    // 速度表示
    Serial.print("移動速度: ");
    Serial.print(speedCmS, 2);  // 小数点以下2桁まで表示
    Serial.print(" cm/s = ");
    Serial.print(speedKmH, 2);  // 小数点以下2桁まで表示
    Serial.println(" km/h");
    Serial.println("-----------------------------------");
    
    // 最後の速度を保存
    lastSpeedKmH = speedKmH;
    
    // 最後の計測時間を保存
    lastElapsedSeconds = elapsedSeconds;
  }
  else if (distance2 >= NEAR_DISTANCE && near2) {
    // 検出フラグをfalseに戻す
    near2 = false;
  }
  // タイマー実行中の表示（オプション）
  if (timerRunning && currentTime % 1000 < 10) {  // 約1秒ごとに表示（点滅を防ぐためのmodulo演算）
    Serial.print("計測中... 経過: ");
    Serial.print((currentTime - startTime) / 1000.0, 1);
    Serial.println(" 秒");
  }
  
  // ディスプレイ更新（100msごと）
  if (currentTime - lastDisplayUpdate >= 100) {
    updateDisplay();
    lastDisplayUpdate = currentTime;
  }
  
  // 測定間隔を設定（10ms）
  delay(10);
}