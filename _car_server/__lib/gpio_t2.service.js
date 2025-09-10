const Gpio = require('pigpio').Gpio;

let GpioPorts = {}

const Ports = [
    { port: 0, mode: "out" }
]

/**
 * GPIOポートを追加する
 * デフォルトのポート（port: 0）が存在する場合は削除し、
 * 新しいポートが既に存在しない場合のみ追加する
 * @param {Object} port - 追加するポート情報
 * @param {number} port.port - ポート番号
 * @param {string} port.mode - ポートのモード（"in" または "out"）
 */
const addPort = (port) => {
    if (Ports[0].port === 0) {
        Ports.pop()
    }
    if (Ports.find(p => p.port === port.port)) {
        console.log(`Port ${port.port} already exi sts`)
    } else{
        Ports.push(port)
    }
}

/**
 * 指定されたポート番号のポートを削除する
 * @param {number} port - 削除するポート番号
 */
const removePort = (port) => {
    const index = Ports.findIndex(p => p.port === port)
    if (index !== -1) {
        Ports.splice(index, 1)
    }
}

/**
 * GPIOポートを初期化する
 * 既存のGPIOポート設定をクリアし、設定されたポートリストに基づいて
 * 新しいGPIOインスタンスを作成する
 */
const initGpio = () => {
    console.log('INITIAL PORTS', Ports)
    if (Object.keys(GpioPorts).length > 0) {
        GpioPorts = {}
    }

    try 
    {
        for (const port of Ports) {
            console.log('SETUP ',port)
            const gpio = new Gpio(port.port, {mode: Gpio.OUTPUT})
            GpioPorts[port['port']] = gpio
        }
    } catch (error) {
        console.log('ERROR', error)
    }

}

/**
 * 指定されたGPIOポートにデジタル値を書き込む
 * @param {number} port - 書き込み先のポート番号
 * @param {number} value - 書き込む値（0または1）
 * @returns {Object} 操作結果のステータスとメッセージ
 * @returns {boolean} returns.status - 操作が成功したかどうか
 * @returns {string} returns.message - 操作の結果メッセージ
 */
const write = (
    port,
    value
) => {
    try {
        if (GpioPorts[String(port)]) {
            GpioPorts[String(port)].digitalWrite(value)
        }
        // B1.digitalWrite(1)
        return {
            status: true,
            message: `Port ${port} value set to ${value}`
        }
    } catch (error) {
        return {
            status: false,
            message: error.message
        }
    }
}

/**
 * 指定されたGPIOポートにPWM値を書き込む
 * @param {number} port - 書き込み先のポート番号
 * @param {number} value - PWM値（0-255の範囲）
 * @returns {Object} 操作結果のステータスとメッセージ
 * @returns {boolean} returns.status - 操作が成功したかどうか
 * @returns {string} returns.message - 操作の結果メッセージ
 */
const pwmWrite = (
    port,
    value
)  => {
    try {
        if (GpioPorts[String(port)]) {
            GpioPorts[String(port)].pwmWrite(value)
        }
        return {
            status: true,
            message: `Port ${port} value set to ${value}`
        }
    } catch (error) {
        return {
            status: false,
            message: error.message
        }
    }
}

/**
 * 指定されたGPIOポートにサーボモーター制御用の値を書き込む
 * @param {number} port - 書き込み先のポート番号
 * @param {number} value - サーボ制御値（通常500-2500マイクロ秒のパルス幅）
 * @returns {Object} 操作結果のステータスとメッセージ
 * @returns {boolean} returns.status - 操作が成功したかどうか
 * @returns {string} returns.message - 操作の結果メッセージ
 */
const searvoWrite = (
    port,
    value
) => {
    try {
        if (GpioPorts[String(port)]) {
            GpioPorts[String(port)].servoWrite(value)
        }
        return {
            status: true,
            message: `Port ${port} value set to ${value}`
        }
    } catch (error) {
        return {
            status: false,
            message: error.message
        }
    }
}


module.exports = {
    addPort,
    removePort,
    initGpio,
    write,
    pwmWrite,
    searvoWrite
}