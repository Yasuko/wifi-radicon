/**
 * WebSocket 接続の再接続やタイムアウト等のオプション。
 */
export type SocketOptionsType = {
    /** 自動再接続を有効にするか */
    reconnection: boolean
    /** 最大再接続試行回数 */
    reconnectionAttempts: number
    /** 再接続の初期間隔 (ms) */
    reconnectionDelay: number
    /** 再接続の最大間隔 (ms) */
    reconnectionDelayMax: number
    /** 再接続間隔のランダム化係数 (0-1) */
    randomizationFactor: number
    /** 接続/送受信のタイムアウト (ms) */
    timeout: number
    /** インスタンス作成時に自動接続するか */
    autoConnect: boolean
}

/**
 * WebSocket サーバーへの接続先設定。
 */
export type OptionsType = {
    /** wss を使用する場合は true */
    isSSL: boolean
    /** 接続先ホスト名またはアドレス (ポート指定可) */
    host: string
    /** 接続先パス (先頭は "/" を推奨) */
    path: string
}

/**
 * 既定のソケットオプション。setSocketOptions で上書き可能。
 */
const SocketOptions: SocketOptionsType = {
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    randomizationFactor: 0.5,
    timeout: 20000,
    autoConnect: true,
}

/**
 * 既定の接続先設定。setOptions で上書き可能。
 */
const Options: OptionsType = {
    isSSL: false,
    host: 'localhost',
    path: '/ws',
}

/**
 * 単一の WebSocket インスタンス (モジュール内で共有)。
 * 未初期化の間は undefined。
 */
let ws: WebSocket | undefined = undefined

/**
 * 接続先設定を部分的に上書きする。
 * @param options 上書きする設定
 */
/** 接続先設定を上書きする。*/
export const setOptions = (options: OptionsType) => {
    Object.assign(Options, options);
}

/**
 * ソケットオプションを部分的に上書きする。
 * @param options 上書きするオプション
 */
/** ソケットの再接続やタイムアウト等のオプションを上書きする。*/
export const setSocketOptions = (options: SocketOptionsType) => {
    Object.assign(SocketOptions, options);
}

/**
 * 現在の WebSocket インスタンスを取得する。
 * @returns WebSocket インスタンス、未初期化時は undefined
 */
/** 現在の WebSocket インスタンスを返す。*/
export const getWs = () => ws

/**
 * WebSocket を初期化して接続を開始する。既に接続済みの場合は何もしない。
 * @returns 成功したら true、失敗したら false
 */
/** WebSocket 接続を初期化する。*/
export const init = (): boolean => {
    if (ws !== undefined && ws.readyState === ws.OPEN) {
        console.log('ws is already open');
        return true
    }

    // Options.isSSL = location.protocol === 'https:'
    const wsProtocol = Options.isSSL ? 'wss://' : 'ws://'

    try {
        console.log('ws init()', wsProtocol + Options.host + '/' + Options.path)
        ws = new WebSocket(wsProtocol + Options.host + '/' + Options.path)
        console.log('ws init() ws:', ws)
        // SocketOptionsの内容をwsに適用
        Object.assign(ws, SocketOptions)
        return true
    } catch (error) {
        console.error('ws init() ERROR:', error)
        return false
    }
}

/**
 * WebSocket のイベントリスナーを設定する。
 * 受信したシグナリングメッセージを各コールバックへ委譲する。
 * @param setOffer 受信した SDP offer を設定するコールバック
 * @param setAnswer 受信した SDP answer を設定するコールバック
 * @param getHasReceivedSdp SDP を受信済みかどうかを返す関数
 * @param addIceCandidate 即時に ICE candidate を追加する関数
 * @param addCandidates 後で処理する ICE candidate をバッファに追加する関数
 */
/** WebSocket の onopen/onerror/onmessage を設定する。*/
export const setupListeners = (
    setOffer: (offer: RTCSessionDescription) => void,
    setAnswer: (answer: RTCSessionDescription) => void,
    getHasReceivedSdp: () => boolean,
    addIceCandidate: (candidate: RTCIceCandidate) => void,
    addCandidates: (candidate: RTCIceCandidate) => void,
) => {
    if (ws === undefined) {
        console.error('ws is undefined')
        return
    }
    ws.onopen = (e) => onWsOpen(e)
    ws.onerror = (e) => onWsError(e)
    ws.onmessage = (e) => onWsMessage(
        e,
        setOffer,
        setAnswer,
        getHasReceivedSdp,
        addIceCandidate,
        addCandidates,
    )
}

/**
 * WebSocket のエラーハンドラ。
 * @param error エラーイベント
 */
const onWsError = (error: Event) => {
    console.error('ws onerror() ERROR:', error);
}

/**
 * WebSocket のオープンハンドラ。
 * @param event オープンイベント
 */
const onWsOpen = (event: Event) => {
    console.log('ws open()');
}

/**
 * WebSocket のメッセージハンドラ。
 * シグナリングメッセージ (offer/answer/candidate/close) を処理する。
 * @param event メッセージイベント
 * @param setOffer SDP offer 設定コールバック
 * @param setAnswer SDP answer 設定コールバック
 * @param getHasReceivedSdp SDP 受信済み判定関数
 * @param addIceCandidate ICE candidate 追加関数 (即時)
 * @param addCandidates ICE candidate 追加関数 (バッファ)
 */
const onWsMessage = (
    event: MessageEvent,
    setOffer: (offer: RTCSessionDescription) => void,
    setAnswer: (answer: RTCSessionDescription) => void,
    getHasReceivedSdp: () => boolean,
    addIceCandidate: (candidate: RTCIceCandidate) => void,
    addCandidates: (candidate: RTCIceCandidate) => void,
) => {
    console.log('ws onmessage() data:', event.data)
    const message = JSON.parse(event.data)
    if (message.type === 'offer') {
        console.log('Received offer ...')
        const offer = new RTCSessionDescription(message)
        console.log('offer: ', offer)
        setOffer(offer)
    }
    else if (message.type === 'answer') {
        console.log('Received answer ...')
        const answer = new RTCSessionDescription(message)
        console.log('answer: ', answer)
        setAnswer(answer)
    }
    else if (message.type === 'candidate') {
        console.log('Received ICE candidate ...')
        const candidate = new RTCIceCandidate(message.ice)
        console.log('candidate: ', candidate)
        if (getHasReceivedSdp()) {
            addIceCandidate(candidate)
        } else {
            addCandidates(candidate)
        }
    }
    else if (message.type === 'close') {
        console.log('peer connection is closed ...')
    }
}

