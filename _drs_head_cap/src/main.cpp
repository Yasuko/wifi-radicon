#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <ESP32Servo.h>
// SPIFFS を先に読み込む必要がある（ESP8266Audio の AudioFileSourceSPIFFS が SPIFFS を参照するため）
#include "FS.h"
#include "SPIFFS.h"
#include "AudioFileSourceSPIFFS.h"
#include "AudioGeneratorMP3.h"
#include "AudioOutputI2S.h"
#include "app_env.h" // generated from .env at build time

#define LED_PIN 27
#define SERVO1_PIN 32
#define DIN_PIN 22
#define LRC_PIN 25
#define BCLK_PIN 26

// オーディオ関連のオブジェクト
AudioFileSourceSPIFFS *audioFile;
AudioGeneratorMP3 *mp3;
AudioOutputI2S *out;

Servo servo1; // サーボモーターのインスタンス作成

const char *filename1 = "/sound.mp3";
const char *filename2 = "/transform.mp3";

// Wi-Fi接続情報（.env の値を PlatformIO の build_flags 経由で取り込み）
// values come from app_env.h

static bool parseIP(const char* s, IPAddress& outIp) {
    if (!s || !*s) return false;
    int b0, b1, b2, b3;
    if (sscanf(s, "%d.%d.%d.%d", &b0, &b1, &b2, &b3) == 4) {
        if ((b0|b1|b2|b3) < 0 || b0>255 || b1>255 || b2>255 || b3>255) return false;
        outIp = IPAddress((uint8_t)b0, (uint8_t)b1, (uint8_t)b2, (uint8_t)b3);
        return true;
    }
    return false;
}

const char* ssid = APP_WIFI_SSID;
const char* password = APP_WIFI_PASSWORD;

// IP strings come from app_env.h

IPAddress local_IP;
IPAddress gateway;
IPAddress subnet;
IPAddress dns;

// ポート（.env の WWW_PORT を使用、未設定は 80）
// Port comes from app_env.h

// ポートAPP_WWW_PORTで動作するHTTPサーバーのインスタンス作成
WebServer server(APP_WWW_PORT);

// MP3ファイル再生関数
void playMP3(const char* filename) {
    // 再生中なら停止
    if (mp3 && mp3->isRunning()) {
        mp3->stop();
        delete mp3;
        delete audioFile;
    }
    
    // 新しい再生インスタンスを作成
    audioFile = new AudioFileSourceSPIFFS(filename);
    mp3 = new AudioGeneratorMP3();
    
    Serial.printf("Playing file: %s\n", filename);
    mp3->begin(audioFile, out);
}


void setup() {
    Serial.begin(115200);
    delay(100);
    Serial.println("\n[boot] Firmware starting");
    Serial.print("[boot] APP_WIFI_SSID= "); Serial.println(ssid && *ssid ? ssid : "<empty>");
    Serial.print("[boot] APP_WIFI_PASSWORD len= "); Serial.println(password ? strlen(password) : 0);
    Serial.print("[boot] APP_LOCAL_IP= "); Serial.println(strlen(APP_LOCAL_IP) ? APP_LOCAL_IP : "<empty>");
    Serial.print("[boot] APP_SUBNET_MASK= "); Serial.println(strlen(APP_SUBNET_MASK) ? APP_SUBNET_MASK : "<empty>");
    Serial.print("[boot] APP_GATEWAY= "); Serial.println(strlen(APP_GATEWAY) ? APP_GATEWAY : "<empty>");
    Serial.print("[boot] APP_DNS= "); Serial.println(strlen(APP_DNS) ? APP_DNS : "<empty>");
    Serial.print("[boot] APP_WWW_PORT= "); Serial.println(APP_WWW_PORT);
    
    // SPIFFSを初期化
    if(!SPIFFS.begin(true)){  // trueフラグを追加してフォーマット対応
        Serial.println("SPIFFS initialization failed!");
        return;
    }
    Serial.println("SPIFFS initialized successfully");

    pinMode(LED_PIN, OUTPUT);
    try {
        servo1.attach(SERVO1_PIN); // サーボモーターを接続
        pinMode(DIN_PIN, OUTPUT);
    } catch (const std::exception& e) {
        Serial.printf("Error occurred: %s\n", e.what());
    }

    // IP設定値をパース
    bool okLocal = parseIP(APP_LOCAL_IP, local_IP);
    bool okSubnet = parseIP(APP_SUBNET_MASK, subnet);
    bool okGateway = parseIP(APP_GATEWAY, gateway);
    bool okDns = parseIP(APP_DNS, dns);
    Serial.printf("[boot] parse results: local=%d subnet=%d gateway=%d dns=%d\n", okLocal, okSubnet, okGateway, okDns);

    // 静的IPの設定（local_IP と gateway が有効なら設定、どちらか無ければ DHCP）
    if (okLocal && okGateway) {
        if (!okSubnet) subnet = IPAddress(255,255,255,0);
        if (!okDns) dns = IPAddress(8,8,8,8);
    WiFi.config(local_IP, gateway, subnet, dns);
    Serial.printf("WiFi static IP configured: %s / gw %s\n", APP_LOCAL_IP, APP_GATEWAY);
    } else {
        Serial.println("WiFi using DHCP (LOCAL_IP or GATEWAY not set)");
    }

    // Wi-Fi接続開始
    WiFi.begin(ssid, password);
    Serial.print("Connecting to Wi-Fi");
    while(WiFi.status() != WL_CONNECTED) {
        delay(500);
        Serial.println(APP_WIFI_SSID);
    }
    Serial.println();
    Serial.print("Connected! IP address: ");
    Serial.println(WiFi.localIP());

    // SPIFFSの内容確認
    File root = SPIFFS.open("/");
    File f = root.openNextFile();
    Serial.println("SPIFFS files:");
    while (f) {
        Serial.print("  ");
        Serial.print(f.name());
        Serial.print(" (");
        Serial.print(f.size());
        Serial.println(" bytes)");
        f = root.openNextFile();
    }

    // I2S設定
    out = new AudioOutputI2S();
    out->SetPinout(BCLK_PIN, LRC_PIN, DIN_PIN);
    out->SetGain(0.8); // 音量設定（0.0〜1.0）

    // HTTPエンドポイントの登録
    server.on("/LED_ON", [](){
        // LED_ONの操作処理
        digitalWrite(LED_PIN, HIGH); // LEDを点灯
        Serial.println("LED ON");
        server.send(200, "text/plain", "LED turned on");
    });
    server.on("/LED_OFF", [](){
        // LED_OFFの操作処理
        digitalWrite(LED_PIN, LOW); // LEDを消灯
        Serial.println("LED OFF");
        server.send(200, "text/plain", "LED turned off");
    });
    server.on("/SERVO1_ON", [](){
        // SERVO1_ONの操作処理
        Serial.println("SERVO1 ON");
        server.send(200, "text/plain", "Servo1 turned on");
        // 90度回転させる
        servo1.write(120); // サーボモーターを120度に設定
    });
    server.on("/SERVO1_OFF", [](){
        // SERVO1_OFFの操作処理
        Serial.println("SERVO1 OFF");
        server.send(200, "text/plain", "Servo1 turned off");
        // 0度に戻す
        servo1.write(0); // サーボモーターを0度に設定
    });

    // 音声再生用のエンドポイントを追加
    server.on("/PLAY_SOUND1", [](){
        playMP3(filename1);  // sound.mp3を再生
        server.send(200, "text/plain", "Playing sound");
    });
    
    // 音声再生用のエンドポイントを追加
    server.on("/PLAY_SOUND2", [](){
        playMP3(filename2);  // sound.mp3を再生
        server.send(200, "text/plain", "Playing sound");
    });

    // サーバーの開始
    server.begin();
    Serial.println("HTTP server started");
}

void loop() {
    // HTTPリクエストの処理
    server.handleClient();
    
    // MP3再生処理を継続する
    if (mp3 && mp3->isRunning()) {
        if (!mp3->loop()) {
            mp3->stop();
            delete mp3;
            mp3 = nullptr;
            delete audioFile;
            audioFile = nullptr;
            Serial.println("MP3 playback finished");
        }
    }
}
