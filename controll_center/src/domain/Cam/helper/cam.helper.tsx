/**
 * Cam helper
 *
 * WebRTC/Ayame を用いたカメラ接続の初期化・接続・切断を提供します。
 * ここで返却する型は `ReturnSuccess<string>` または `ReturnError` で、
 * 呼び出し側で成否とメッセージを判定できます。
 */
import {
    connect, disconnect, play
} from "@/src/__lib/webrtc.service"
import {
    connect as connectAyame,
    disconnect as disconnectAyame,
} from "@/src/__lib/ayame.service"
import { ReturnSuccess, ReturnError } from "@/src/definisions"


/**
 * カメラ機能の初期化を行います。
 *
 * 現在は Ayame への接続開始を行います（非同期開始）。
 * 引数の video は、将来的にストリームのアタッチ先として利用される想定です。
 *
 * 注意: 内部で例外が発生した場合でも throw せず、`ReturnError` を返します。
 *
 * @param video - リモートストリームを描画するための `HTMLVideoElement`（現時点では未使用）
 * @returns 成功時は `{ status: true, message: 'success' }`、失敗時は `{ status: false, message: 'error' }`
 */
export const initializeCam = async (
    video: HTMLVideoElement
): Promise<ReturnSuccess<string> | ReturnError> => {
    try {
        connectAyame()
        return { status: true, message: 'success' }
    } catch (e) {
        console.error(e)
        return { status: false, message: 'error' }
    }
    
}

/**
 * カメラ（Ayame 経由の WebRTC）へ接続し、再生を開始します。
 *
 * 内部で `connectAyame()` を await し、続けて `play()` を呼び出します。
 * 注意: 例外は catch され、`ReturnError` を返します。
 *
 * @returns 成功時は `{ status: true, message: 'success' }`、失敗時は `{ status: false, message: 'error' }`
 */
export const connectCam = async (): Promise<ReturnSuccess<string> | ReturnError> => {
    try {
        await connectAyame()
        play()
        return { status: true, message: 'success' }
    } catch (e) {
        console.error(e)
        return { status: false, message: 'error' }
    }
}

/**
 * カメラ（Ayame 経由の WebRTC）接続を切断します。
 *
 * 内部で `disconnectAyame()` を await します。
 * 注意: 例外は catch され、`ReturnError` を返します。
 *
 * @returns 成功時は `{ status: true, message: 'success' }`、失敗時は `{ status: false, message: 'error' }`
 */
export const disconnectCam = async (): Promise<ReturnSuccess<string> | ReturnError> => {
    try {
        await disconnectAyame()
        return { status: true, message: 'success' }
    } catch (e) {
        console.error(e)
        return { status: false, message: 'error' }
    }
}