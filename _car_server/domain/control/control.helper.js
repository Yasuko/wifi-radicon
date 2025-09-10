/**
 * @fileoverview ラジコン制御システム用のコントロールヘルパーモジュール
 * GPIO、I2C、PWM、サーボモーターを使用してラジコンの制御を行う
 * DualShock4コントローラーからの入力を受け取り、モーターやサーボを制御する
 * 
 * @requires gpio_t2.service - GPIO制御サービス
 * @requires i2c-bus - I2C通信ライブラリ
 * 
 * @author Robot Control System
 * @version 1.0.0
 */

const gpio = require('../../__lib/gpio_t2.service')
const i2c = require('i2c-bus'); // 追加

/** @constant {number} I2C_BUS_NUMBER - SDA/SCLを扱うI2Cバス番号 */
const I2C_BUS_NUMBER = 1;       

/** @constant {number} ARDUINO_ADDR - ArduinoのI2Cアドレス */
const ARDUINO_ADDR = 0x08;      

/** @constant {number} DRS_MAX - DRSモード時のモーターパワー最大値 */
const DRS_MAX = 200;

/** @constant {number} NONDRS_MAX - 通常モード時のモーターパワー最大値 */
const NONDRS_MAX = 150;

/** @type {Object|null} i2cBus - I2Cバスのインスタンス */
let i2cBus;

/**
 * @typedef {Object} ButtonMapType
 * @property {boolean} up - 上ボタンの状態
 * @property {boolean} down - 下ボタンの状態  
 * @property {boolean} left - 左ボタンの状態
 * @property {boolean} right - 右ボタンの状態
 * @property {number} left_stick_x - 左スティックのX軸値
 * @property {number} left_stick_y - 左スティックのY軸値
 * @property {boolean} left_stick - 左スティック押し込みの状態
 * @property {number} right_stick_x - 右スティックのX軸値
 * @property {number} right_stick_y - 右スティックのY軸値
 * @property {boolean} right_stick - 右スティック押し込みの状態
 * @property {boolean} triangle - 三角ボタンの状態
 * @property {boolean} circle - 丸ボタンの状態
 * @property {boolean} cross - バツボタンの状態
 * @property {boolean} square - 四角ボタンの状態
 * @property {boolean} l1 - L1ボタンの状態
 * @property {boolean} l2 - L2ボタンの状態
 * @property {boolean} l3 - L3ボタンの状態
 * @property {boolean} r1 - R1ボタンの状態
 * @property {boolean} r2 - R2ボタンの状態
 * @property {boolean} r3 - R3ボタンの状態
 * @property {number} left_axes - 左アナログトリガーの値
 * @property {number} right_axes - 右アナログトリガーの値
 * @property {boolean} start - スタートボタンの状態
 * @property {boolean} select - セレクトボタンの状態
 */
let ButtonMap = {
    up: false,
    down: false,
    left: false,
    right: false,
    left_stick_x: 0,
    left_stick_y: 0,
    left_stick: false,
    right_stick_x: 0,
    right_stick_y: 0,
    right_stick: false,
    triangle: false,
    circle: false,
    cross: false,
    square: false,
    l1: false,
    l2: false,
    l3: false,
    r1: false,
    r2: false,
    r3: false,
    left_axes: 1,
    right_axes: 1,
    start: false,
    select: false,
}

/**
 * @typedef {Object} MotorPortsType
 * @property {number} HANDLE - サーボモーター（ハンドル）のピン番号
 * @property {number} INITIAL_ANGLE - サーボモーターの初期角度
 * @property {boolean} INITIAL - 初期化状態のフラグ
 */
const MotorPorts = {
    MORTOR_POWER: 1,
    HANDLE: 17,
    INITIAL_ANGLE: 850,
    INITIAL: false
}

/**
 * I2Cバスを初期化してオープンする関数
 * エラーハンドリング付きでI2Cバスを安全に開く
 * @returns {boolean} 初期化が成功した場合はtrue、失敗した場合はfalse
 */
const initI2C = () => {
    try {
        console.log(`Attempting to open I2C bus ${I2C_BUS_NUMBER}...`);
        i2cBus = i2c.openSync(I2C_BUS_NUMBER);
        console.log('I2C bus opened successfully');
        return true;
    } catch (err) {
        console.error('Failed to open I2C bus:', err);
        return false;
    }
};

/**
 * ArduinoへI2Cデータを送信する関数
 * 0～255の範囲のデータを送信し、toggleがtrueの場合は255を加算する
 * @param {number} data - 送信するデータ（0～255の範囲）
 * @param {boolean} toggle - trueの場合、dataに255を加算して送信する
 */
const sendI2cData = (data, toggle) => { 
    if (!i2cBus) {
        console.error('I2C bus not initialized');
        return;
    }
	const value = (toggle === true) ? 255 + data : data;
	try {
		const highByte = (value >> 8) & 0xFF;
		const lowByte = value & 0xFF;
		const buffer = Buffer.from([highByte, lowByte]);
		i2cBus.i2cWriteSync(ARDUINO_ADDR, buffer.length, buffer);
        console.log(`I2C write (2 bytes): high ${highByte}, low ${lowByte} to address ${ARDUINO_ADDR}`);
	} catch (err) {
		console.error("I2C write error:", err);
        iscBus.closeSync();
        console.log('I2C bus closed due to error');
        i2cBus = null;
        initI2C();
	}
}

/**
 * システムの初期設定を行う非同期関数
 * I2C、GPIO、PWM、サーボモーターの初期化と設定を実行する
 * @async
 * @returns {Promise<void>} 設定処理の完了を示すPromise
 * @throws {Error} GPIO初期化に失敗した場合にエラーをスロー
 */
const setup = async () => {
    try {
        console.log('Starting setup...');
        
        if (MotorPorts.INITIAL) {
            console.log('Already initialized, skipping setup');
            return;
        }
        
        // I2C初期化
        const i2cInitialized = initI2C();
        if (!i2cInitialized) {
            console.warn('I2C initialization failed, continuing without I2C');
        }
        
        console.log('Adding GPIO ports...');
        gpio.addPort({port: MotorPorts.HANDLE, mode: 'out'})

        console.log('Initializing GPIO...');
        try {
            await gpio.initGpio();
            console.log('GPIO initialized successfully');
        } catch (err) {
            console.error('Failed to initialize GPIO:', err);
            throw new Error('GPIO initialization failed');
        }

        console.log('Setting up PWM for motors...');
        try {
            console.log(gpio.pwmWrite(MotorPorts.MOROT1_IN, MotorPorts.MORTOR_POWER))
            console.log(gpio.pwmWrite(MotorPorts.MOROT1_OUT, MotorPorts.MORTOR_POWER))
        } catch (err) {
            console.error('Failed to set PWM:', err);
        }

        MotorPorts.INITIAL = true;

        console.log('Setting up servo...');
        try {
            gpio.searvoWrite(MotorPorts.HANDLE, MotorPorts.INITIAL_ANGLE);
        } catch (err) {
            console.error('Failed to write to servo:', err);
        }
        
        console.log('Starting button interval...');
        intervalButton();
        console.log('Setup complete');
    } catch (error) {
        console.error('Setup failed:', error);
        throw error;
    }
}

/**
 * コントローラーの入力に基づいてモーターやサーボを制御する関数
 * ボタンの状態に応じてGPIOの出力、PWM、サーボの角度を制御し、I2Cデータも送信する
 * @param {Object} button - コントローラーのボタン状態を含むオブジェクト
 * @param {boolean} button.up - 上ボタンの状態
 * @param {boolean} button.down - 下ボタンの状態
 * @param {boolean} button.left - 左ボタンの状態
 * @param {boolean} button.right - 右ボタンの状態
 * @param {number} button.left_axes - 左アナログトリガーの値
 * @param {number} button.right_axes - 右アナログトリガーの値
 * @param {boolean} drs - DRS（ドラッグリダクションシステム）モードの有効/無効
 */
const control = (button, drs) => {
    try {
        const now = new Date().getTime()
        ButtonMap = button

        if (button.right_axes > 1) {
            TriggerTimer.right_axes = now
            if (drs) {
                MotorPorts.MORTOR_POWER = (Number(button.right_axes) > DRS_MAX) ? DRS_MAX : Number(button.right_axes)
            } else {
                MotorPorts.MORTOR_POWER = (Number(button.right_axes) > NONDRS_MAX) ? NONDRS_MAX : Number(button.right_axes)
            }

            // I2Cデータ送信
            sendI2cData(button.right_axes, false);
        }
        if (button.left_axes > 1 && button.right_axes === 1) {
            TriggerTimer.left_axes = now
            if (drs) {
                MotorPorts.MORTOR_POWER = (Number(button.left_axes) > DRS_MAX) ? DRS_MAX : Number(button.left_axes)
            } else {
                MotorPorts.MORTOR_POWER = (Number(button.left_axes) > NONDRS_MAX) ? NONDRS_MAX : Number(button.left_axes)
            }
            // I2Cデータ送信
            sendI2cData(button.left_axes, true);
        }
        if (button.up) {
            PushedTimer.up = now
            console.log(gpio.write(16, 1))
            
        }
        if (button.down) {
            PushedTimer.down = now
            console.log(gpio.write(20, 1))
        }
        if (button.left) {
            PushedTimer.left = now
            PushedTimer.right = 0
            console.log(gpio.searvoWrite(MotorPorts.HANDLE, 550))
        }
        if (button.right) {
            PushedTimer.left = 0
            PushedTimer.right = now
            console.log(gpio.searvoWrite(MotorPorts.HANDLE, 1150))
        }
    } catch (error) {
        console.error('Error in control function:', error);
    }
}

/**
 * @typedef {Object} PushedTimerType
 * @description ボタンが押された時刻を記録するオブジェクト
 * 各プロパティはボタンが押された時のタイムスタンプを保持する
 */
const PushedTimer = {
    up: 0,
    down: 0,
    left: 0,
    right: 0,
    left_stick: 0,
    right_stick: 0,
    triangle: 0,
    circle: 0,
    cross: 0,
    square: 0,
    l1: 0,
    l2: 0,
    l3: 0,
    r1: 0,
    r2: 0,
    r3: 0,
    start: 0,
    select: 0,
}

/**
 * @typedef {Object} TriggerTimerType  
 * @description アナログトリガーが操作された時刻を記録するオブジェクト
 * 各プロパティはトリガーが操作された時のタイムスタンプを保持する
 */
const TriggerTimer = {
    left_stick_x: 0,
    left_stick_y: 0,
    right_stick_x: 0,
    right_stick_y: 0,
    left_axes: 0,
    right_axes: 0,
}

/**
 * ボタンの押下状態を定期的に監視し、タイムアウト処理を行う関数
 * 50ms間隔で実行され、ボタンが離された時や長時間押された時の処理を行う
 * - PushedTimer: ボタンが50ms以上離されている場合にGPIOをオフにする
 * - TriggerTimer: トリガーOffから200ms以上経過した場合にモーターを停止する
 */
const intervalButton = () => {

    const now = new Date().getTime()

    Object.keys(PushedTimer).forEach((button) => { 
        if (PushedTimer[button] > 0 && now - PushedTimer[button] > 50) {
            if (ButtonMap[button] === false) {
                switch (button) {
                    case 'up':
                        gpio.write(16, 0)
                        break
                    case 'down':
                        gpio.write(20, 0)
                        break
                    case 'left':
                        gpio.searvoWrite(MotorPorts.HANDLE, MotorPorts.INITIAL_ANGLE)
                        break
                    case 'right':
                        gpio.searvoWrite(MotorPorts.HANDLE, MotorPorts.INITIAL_ANGLE)
                        break
                }
            }
        }
    })

    Object.keys(TriggerTimer).forEach((button) => {
        if (TriggerTimer[button] > 0 && (now - TriggerTimer[button]) > 200) {
            if (ButtonMap[button] > 0) {
                if (MotorPorts.MORTOR_POWER > 1) {
                    MotorPorts.MORTOR_POWER = 1
                    console.log('stop')
                    TriggerTimer[button] = 0
                    ButtonMap[button] = 1

                } else {
                    ButtonMap[button] = 0
                }
            }
        }
    })

    setTimeout(() => {
        intervalButton()
    }, 50)
}

/**
 * プロセス終了時のクリーンアップ処理
 * SIGINT（Ctrl+C）シグナルを受信した時にI2Cバスを適切に閉じる
 */
process.on('SIGINT', () => {
    console.log('Cleaning up...');
    if (i2cBus) {
        try {
            i2cBus.closeSync();
            console.log('I2C bus closed');
        } catch (err) {
            console.error('Error closing I2C bus:', err);
        }
    }
    process.exit();
});

/**
 * @module control.helper
 * @description ラジコン制御用のヘルパー関数をエクスポート
 * @exports {Object} setup - システム初期化関数
 * @exports {Object} control - コントローラー制御関数
 */
module.exports = {
    setup,
    control
}