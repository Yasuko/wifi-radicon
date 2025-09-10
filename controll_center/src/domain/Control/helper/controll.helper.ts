import { ReturnSuccess, ReturnError } from "@/src/definisions"

import {
    ButtonStatus,
    init
} from "@/src/__lib/ds4.service"
import {
    socketTest,
    buttonSend
} from "@/src/domain/Control/helper/socket.helper"
import { DualSenseStateType } from "@/src/__lib/_helper/webhid_ds"


const BS = ButtonStatus

/**
 * コントロールの初期化と WebSocket 準備を行う。
 * DualSense のイベントを `buttonSend` 経由でサーバーへ送るように設定する。
 * @returns 成否とメッセージ
 */
export const controlDispatch = async (
): Promise<ReturnSuccess<string> | ReturnError> => {

    await socketTest()

    initDS4()
    init(buttonSend)
    // init(exportStatus)

    return {
        status: true,
        message: ''
    }
}

/**
 * DualSense のテスト初期化を行う。
 * `exportStatus` をイベントハンドラにして UI 要素へ反映する。
 * @returns 成否とメッセージ
 */
export const ds4Test = (): ReturnSuccess<string> | ReturnError => {
    initDS4()
    init(exportStatus)
    return {
        status: true,
        message: ''
    }
}

/**
 * 画面上のボタン/スティック/センサー表示用要素を取得し、`ButtonStatus` にバインドする。
 */
export const initDS4 = (): void => {
    BS.triangle = document.getElementById('triangle') as HTMLDivElement
    BS.circle = document.getElementById('circle') as HTMLDivElement
    BS.cross = document.getElementById('cross') as HTMLDivElement
    BS.square = document.getElementById('square') as HTMLDivElement
    BS.dPadUp = document.getElementById('up') as HTMLDivElement
    BS.dPadDown = document.getElementById('down') as HTMLDivElement
    BS.dPadLeft = document.getElementById('left') as HTMLDivElement
    BS.dPadRight = document.getElementById('right') as HTMLDivElement
    BS.l1 = document.getElementById('leftTrigger1') as HTMLDivElement
    BS.l2 = document.getElementById('leftTrigger2') as HTMLDivElement
    BS.l3 = document.getElementById('leftTrigger3') as HTMLDivElement
    BS.r1 = document.getElementById('rightTrigger1') as HTMLDivElement
    BS.r2 = document.getElementById('rightTrigger2') as HTMLDivElement
    BS.r3 = document.getElementById('rightTrigger3') as HTMLDivElement
    BS.leftAxes = document.getElementById('leftAxes') as HTMLDivElement
    BS.rightAxes = document.getElementById('rightAxes') as HTMLDivElement
    BS.leftStick = document.getElementById('leftStick') as HTMLDivElement
    BS.rightStick = document.getElementById('rightStick') as HTMLDivElement
    BS.gyroX = document.getElementById('gyroX') as HTMLDivElement
    BS.gyroY = document.getElementById('gyroY') as HTMLDivElement
    BS.gyroZ = document.getElementById('gyroZ') as HTMLDivElement
    BS.accelX = document.getElementById('accelX') as HTMLDivElement
    BS.accelY = document.getElementById('accelY') as HTMLDivElement
    BS.accelZ = document.getElementById('accelZ') as HTMLDivElement
    BS.touchX = document.getElementById('touchX') as HTMLDivElement
    BS.touchY = document.getElementById('touchY') as HTMLDivElement

    BS.logs = document.getElementById('logs') as HTMLDivElement
}

/**
 * DualSense の状態を UI へ反映するハンドラ。
 * @param state DualSense の状態
 * @param data  生データ (バッテリーなどのログ用途)
 */
const exportStatus = (
    state: DualSenseStateType,
    data: DataView,
) => {

    if (state === null) return
    //if (controller === null) return
    
    ButtonStatus.logs!.innerHTML = String(data.getUint8(29));

    ButtonStatus.triangle!.innerText = state.buttons.triangle ? 'Pressed' : 'Not Pressed'
    ButtonStatus.circle!.innerText = state.buttons.circle ? 'Pressed' : 'Not Pressed'
    ButtonStatus.cross!.innerText = state.buttons.cross ? 'Pressed' : 'Not Pressed'
    ButtonStatus.square!.innerText = state.buttons.square ? 'Pressed' : 'Not Pressed'

    ButtonStatus.dPadUp!.innerText = state.buttons.dPadUp ? 'Pressed' : 'Not Pressed'
    ButtonStatus.dPadDown!.innerText = state.buttons.dPadDown ? 'Pressed' : 'Not Pressed'
    ButtonStatus.dPadLeft!.innerText = state.buttons.dPadLeft ? 'Pressed' : 'Not Pressed'
    ButtonStatus.dPadRight!.innerText = state.buttons.dPadRight ? 'Pressed' : 'Not Pressed'

    ButtonStatus.l1!.innerText = state.buttons.l1 ? 'Pressed' : 'Not Pressed'
    ButtonStatus.l2!.innerText = state.buttons.l2 ? 'Pressed' : 'Not Pressed'
    ButtonStatus.l3!.innerText = state.buttons.l3 ? 'Pressed' : 'Not Pressed'
    ButtonStatus.r1!.innerText = state.buttons.r1 ? 'Pressed' : 'Not Pressed'
    ButtonStatus.r2!.innerText = state.buttons.r2 ? 'Pressed' : 'Not Pressed'
    ButtonStatus.r3!.innerText = state.buttons.r3 ? 'Pressed' : 'Not Pressed'

    ButtonStatus.leftAxes!.innerText = `(${state.axes.l2})`
    ButtonStatus.rightAxes!.innerText = `(${state.axes.r2})`

    ButtonStatus.leftStick!.innerText = `(${state.axes.leftStickX}, ${state.axes.leftStickY})`
    ButtonStatus.rightStick!.innerText = `(${state.axes.rightStickX}, ${state.axes.rightStickY})`

}