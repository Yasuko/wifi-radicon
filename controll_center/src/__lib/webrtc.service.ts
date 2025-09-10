/**
 * WebRTC サービスモジュール
 *
 * - シグナリング(WebSocket)初期化
 * - Offer/Answer 生成と受信処理の委譲
 * - 受信映像の出力先設定
 * - DataChannel 送受信の入口
 *
 * 本ファイルは helper 層に処理を委譲し、アプリ側から利用しやすい API を提供します。
 */

import {
    init,
    setOptions,
    setupListeners,
    getWs,
} from './_helper/websocket.helper'

import {
    makeOffer, setWebSocket,
    setCodec as _setCodec,
    setRemoteVideo as _setRemoteVideo,
    setOffer, setAnswer, addIceCandidate, addCandidates,
    getDataChannel,
    play as _play, stop,
    sendData,
    getHasReceivedSdp
} from './_helper/webrtc.helper'

import {
    CODEC_TYPE
} from './_helper/webrtc.helper'

/**
 * CODEC_TYPE
 *
 * - 受信/送信に利用する映像コーデックの種別を表す型です。
 * - 実体の定義は `./_helper/webrtc.helper` にあります。
 *
 * 用途: {@link setCodec} の引数として使用します。
 */

/**
 * 現在の RTCPeerConnection の参照。
 *
 * 注意: 実体は helper 層で管理される場合があります。本変数は接続状態の判定に用います。
 *
 * @remarks
 * - 本モジュールでは生成・破棄を直接は行わず、`disconnect` 時の状態確認に利用します。
 */
let peerConnection: RTCPeerConnection | undefined = undefined

/**
 * DataChannel の参照。
 *
 * 接続確立後に {@link connect} の処理で {@link getDataChannel} から取得されることがあります。
 * 送信自体は {@link sendDataChannel} を経由して行います。
 */
let dataChannel: RTCDataChannel | undefined = undefined

/**
 * シグナリング用 WebSocket インスタンス。
 *
 * {@link initialize} 実行後に設定され、各種シグナリングメッセージの送受信に利用されます。
 */
let ws: WebSocket | undefined = undefined


/**
 * 受信映像を描画する video 要素を登録します。
 *
 * @param videoElement 要素の id 文字列、または HTMLVideoElement。既定は 'remote_video'
 * @param control DataChannel を用いた制御を有効にするか。既定は true
 */
export const setRemoteVideo = (
    videoElement: string | HTMLVideoElement = 'remote_video',
    control: boolean = true
): void => {
    const remoteVideo = typeof videoElement === 'string'
                    ? document.getElementById(videoElement) as HTMLVideoElement
                    : videoElement
    _setRemoteVideo(remoteVideo as HTMLVideoElement, control)
}

/**
 * 映像コーデックを指定します。
 *
 * @param codecType 使用するコーデック種別
 * @returns なし
 * @remarks
 * - コーデック適用の成否は内部状態やブラウザのサポートに依存します。
 */
export const setCodec = (codecType: CODEC_TYPE): void => {
    _setCodec(codecType)
}

/**
 * シグナリング WebSocket を初期化し、必要なイベントリスナーを登録します。
 *
 * @param url シグナリングサーバのホスト名または IP
 * @param path シグナリングのパス
 * @param isSSL SSL を使用するかどうか (wss)。既定は false
 */
export const initialize = (
    url: string,
    path: string,
    isSSL: boolean = false,
) => {
    setOptions({
        host: url, path, isSSL})
    if (init()) {
        ws = getWs()
        setupListeners(setOffer, setAnswer, getHasReceivedSdp, addIceCandidate, addCandidates)
    }
}

/**
 * WebRTC 接続を開始します。必要に応じて Offer を生成し、DataChannel を取得します。
 * WebSocket が初期化されていない場合は何もしません。
 *
 * @returns なし
 * @remarks
 * - 既に peer connection がある場合は新規に作成しません。
 * - DataChannel の参照は内部の {@link dataChannel} に保持されます。
 */
export const connect = () => {
    if (ws === undefined) {
        console.error('websocket is not initialized.')
        return
    }

    console.group()
    if (!peerConnection) {
        console.log('make Offer')
        makeOffer()
    }
    else {
        console.warn('peer connection already exists.');
    }
    dataChannel = getDataChannel()
    console.groupEnd()
    setWebSocket(ws)
}

/**
 * WebRTC 接続と関連リソースをクローズします。
 * 可能であればシグナリングへ close メッセージも送信します。
 *
 * @returns なし
 * @remarks
 * - 既に切断済みであれば何も行いません。
 * - 再接続する場合は {@link initialize} 済みの状態で {@link connect} を呼び出してください。
 */
export const disconnect = () => {
    console.group();
    if (peerConnection !== undefined) {
        if (peerConnection.iceConnectionState !== 'closed') {
            peerConnection.close()
            peerConnection = undefined
            if (ws && ws.readyState === 1) {
                const message = JSON.stringify({ type: 'close' });
                ws.send(message)
            }
            console.log('sending close message')
            stop()
            return
        }
    }
    console.log('peerConnection is closed.')
    console.groupEnd()
}

/**
 * 受信ストリームの再生を開始します。
 */
export const play = () => {
    _play()
}

/**
 * DataChannel でメッセージを送信します。
 *
 * @param message 送信するペイロード（空文字列等は無視されます）
 */
export const sendDataChannel = (message: any) => {
    if (message.length == 0) {
        return
    }
    sendData(message)
}