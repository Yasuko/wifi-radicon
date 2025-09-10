#include <Arduino.h>
#include <Wire.h> // 追加: I2C用ライブラリ

#define SDA 4 // SDカードのCSピン   A4
#define SCL 5 // SDカードのSCKピン  A5
#define D6 6 // モーター制御PIN1
#define D5 5 // モーター制御PIN2

volatile int pwm = 0; // 変更: pwmをconstからvolatileな変数に変更
const int pwm_max = 150; // PWMの最大値
volatile unsigned long lastReceived = 0; // 追加: 最後の受信時刻を記録する変数
bool targetMotor = false; // 追加: ターゲットモーターの状態を記録する変数
const int FADE_TIME_MS = 200; // 追加: モーター減速時間（ミリ秒）

// 変更: receiveEvent関数を2バイト受信に対応
void receiveEvent(int howMany) {
    // 2バイト以上受信できる場合のみ処理
    if (Wire.available() < 2) return;  // 最低2バイト必要

    int highByte = Wire.read(); // 1バイト目：上位バイト
    int lowByte = Wire.read();  // 2バイト目：下位バイト
    int value = (highByte << 8) | lowByte; // 2バイト合成して0～510の値に

    // 値が0～510以外は0とする
    if (value < 0 || value > 510) {
        pwm = 0;
    } else {
        if (value > 255) {
            targetMotor = true; // 追加: ターゲットモーターをONにする
            pwm = value - 255;

            // max値を超えた場合は最大値に制限
            if (pwm > pwm_max) {
                pwm = pwm_max;
            }
            Serial.print("Received I2C Reverse: ");
            Serial.println(pwm);
        } else {
            targetMotor = false; // 追加: ターゲットモーターをOFFにする
            pwm = value;

            // max値を超えた場合は最大値に制限
            if (pwm > pwm_max) {
                pwm = pwm_max;
            }
            Serial.print("Received I2C Around: ");
            Serial.println(pwm);
        }
    }
    lastReceived = millis();
}

void setup() {
    Serial.begin(115200);
    
    // ピン初期化
    pinMode(D6, OUTPUT); // モーター制御PIN1→D6
    pinMode(D5, OUTPUT); // モーター制御PIN2→D5
    
    // 初期状態：両ピンとも0
    analogWrite(D6, 0);
    analogWrite(D5, 0);
    
    // 追加: I2Cの初期化（Arduinoをスレーブとして設定、アドレスは0x08）
    Wire.begin(0x08);
    Wire.onReceive(receiveEvent);
}

void loop() {
    // 追加: I2Cで受信したpwmの値をD6へ出力
    if (targetMotor) {
        analogWrite(D6, 0); // ターゲットモーターがONの場合はD5を0に設定
        analogWrite(D5, pwm); // D6にpwmを設定
    } else {
        analogWrite(D6, pwm); // D5にpwmを設定
        analogWrite(D5, 0); // ターゲットモーターがOFFの場合はD6を0に設定
    }
    
    // 追加: 最後の受信から0.5秒以上経過している場合、FADE_TIME_MS(200ms)かけてpwmを徐々に0に下げる
    if (millis() - lastReceived > 100 && pwm > 0) {
        if (targetMotor) {
            analogWrite(D5, 0); // ターゲットモーターがONの場合はD5に設定
        } else {
            analogWrite(D6, 0); // ターゲットモーターがOFFの場合はD6に設定
        }
        pwm = 0; // pwmを0に設定
    }
    delay(10);
}