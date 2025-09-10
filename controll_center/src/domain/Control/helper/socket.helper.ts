import { getConfig } from '@/config'
import {
    SocketClient2Service
} from '@/src/__lib/socket_client2.service'

import {
    ControlType
} from '@/src/definisions'
import { DualSenseStateType } from '@/src/__lib/_helper/webhid_ds'

/**
 * WebSocket クライアントのシングルトン参照。
 * socketTest() で初期化され、ほかの送信関数が利用する。
 */
let ws: SocketClient2Service | null = null

/**
 * WebSocket サーバーへ接続し、リスン開始後にルームへ参加する初期化関数。
 * @returns Promise<void>
 */
export const socketTest = async (): Promise<void> => {
    ws = SocketClient2Service.call(
            8800,
            getConfig('WebSocket'),
        )
    
    ws.listen()
    await sleep(1000)
    ws.joinRoom()
    
}

/**
 * 単発のコントロール入力をサーバーへ送信する。
 * @param button 送信するコントロール入力
 * @returns Promise<void>
 */
export const socketSend = async (
    button: ControlType
): Promise<void> => {
    if (!ws) {
        console.log('ws is not connected')
        return
    }
    ws.send({
        job: 'other',
        data: JSON.stringify({
            task: 'ctrl',
            button: button
        })
    })
}

/**
 * DualSense の現在状態をサーバーへ送信する。
 * 軸(L2/R2)はサーバー側の仕様に合わせて 1〜255 の整数へ変換して送信する。
 * @param state DualSense の状態
 * @param data 追加データ (未使用)
 * @returns Promise<void>
 */
export const buttonSend = async (
    state: DualSenseStateType,
    data: DataView
): Promise<void> => {
    if (!ws) {
        console.log('ws is not connected')
        return
    }

    ws.send({
        job: 'other',
        data: JSON.stringify({
            task: 'ctrl',
            button: {
                up: state.buttons.dPadUp,
                down: state.buttons.dPadDown,
                left: state.buttons.dPadLeft,
                right: state.buttons.dPadRight,
                left_stick_x: state.axes.leftStickX,
                left_stick_y: state.axes.leftStickY,
                left_stick: state.buttons.l3,
                right_stick_x: state.axes.rightStickX,
                right_stick_y: state.axes.rightStickY,
                right_stick: state.buttons.r3,
                triangle: state.buttons.triangle,
                circle: state.buttons.circle,
                cross: state.buttons.cross,
                square: state.buttons.square,
                l1: state.buttons.l1,
                l2: state.buttons.l2,
                l3: state.buttons.l3,
                r1: state.buttons.r1,
                r2: state.buttons.r2,
                r3: state.buttons.r3,
                left_axes: convertRange(state.axes.l2),
                right_axes: convertRange(state.axes.r2),
                start: state.buttons.start,
                select: state.buttons.select,
            }
        })
    })
}

/**
 * DRS 関連のエンドポイント命令を送信する。
 * @param endpoint 実行するエンドポイント識別子
 * @returns Promise<void>
 */
export const drsSend = async (
    endpoint: string,
): Promise<void> => {
    if (!ws) {
        console.log('ws is not connected')
        return
    }
    console.log('drsSend', endpoint)
    ws.send({
        job: 'other',
        data: JSON.stringify({
            task: 'drs',
            endpoint: endpoint
        })
    })
}

/**
 * 0.0〜1.0 の値を 1〜255 の整数へ線形変換する。
 * @param value 0.0〜1.0 の値
 * @returns 1〜255 の整数
 * @throws Error 値が範囲外の場合に投げられる
 */
export const convertRange = (value: number): number => {
    if (value < 0 || value > 1) {
        throw new Error('Value must be between 0.0 and 1.0');
    }
    return Math.round(value * 254) + 1;
}

/**
 * 指定ミリ秒だけ待機する。
 * @param msec 待機時間 (ミリ秒)
 * @returns Promise<void>
 */
const sleep = (msec: number) => new Promise(resolve => setTimeout(resolve, msec))