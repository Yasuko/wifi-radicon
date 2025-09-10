
/** WebRTCでサポートされているコーデックの種類 */
export type CODEC_TYPE = 'H264' | 'VP8' | 'VP9' | 'AV1'

/** リモートビデオを表示するHTMLVideoElement */
let remoteVideo: HTMLVideoElement | undefined = undefined

/** WebRTC Peer Connection */
let peerConnection: RTCPeerConnection | undefined = undefined
/** データチャネル（シリアル通信用） */
let dataChannel: RTCDataChannel | undefined = undefined
/** ICE候補のキュー */
let candidates: RTCIceCandidate[] = [];
/** SDPを受信済みかどうかのフラグ */
let hasReceivedSdp = false;
/** 使用するコーデック */
let codec: CODEC_TYPE = 'H264'

/** WebSocketインスタンス */
let ws: WebSocket | undefined = undefined

/** ICEサーバーの設定 */
// iceServer 
const iceServers = [
    { 'urls': 'stun:stun.l.google.com:19302' }
]
/** PeerConnectionの設定 */
// peer connection configuration
const peerConnectionConfig = {
    'iceServers': iceServers
}

/**
 * リモートビデオのHTMLVideoElementを設定する
 * @param video 映像表示用のHTMLVideoElement
 * @param control ビデオコントロールの表示有無
 */
export const setRemoteVideo = (
    video: HTMLVideoElement,
    control: boolean
) => {
    remoteVideo = video
    remoteVideo.controls = control
}

/**
 * 使用するコーデックを設定する
 * @param codecType 設定するコーデックの種類
 */
export const setCodec = (codecType: CODEC_TYPE) => {
    codec = codecType
}

/**
 * WebSocketインスタンスを設定する
 * シグナリング用 WebSocket を設定する。
 * @param webSocket 使用するWebSocketインスタンス
 */
export const setWebSocket = (webSocket: WebSocket) => {
    ws = webSocket
}

/**
 * SDPを受信済みかどうかの状態を取得する
 * @returns SDPを受信済みの場合true、未受信の場合false
 */
export const getHasReceivedSdp = (): boolean => {
    return hasReceivedSdp
}

/**
 * データチャネルのインスタンスを取得する
 * @returns データチャネルのインスタンス（未初期化の場合はundefined）
 */
export const getDataChannel = (): RTCDataChannel | undefined => {
    return dataChannel
}

/**
 * リモートビデオの再生を開始する
 */
export const play = () => {
    if (remoteVideo) {
        remoteVideo.play()
    }
}

/**
 * リモートビデオの再生を停止し、ソースをクリアする
 */
export const stop = () => {
    if (remoteVideo) {
        remoteVideo.pause()
        remoteVideo.srcObject = null
    }
}

/**
 * データチャネル経由でバイナリデータを送信する
 * @param message 送信するバイナリデータ
 */
export const sendData = (message: Uint8Array) => {
    if (dataChannel == null || dataChannel.readyState != "open") {
        return
    }
    if (dataChannel) {
        // 型定義の互換性のため、ArrayBuffer バックのビューにコピーして送信
        const ab = new ArrayBuffer(message.byteLength)
        const view = new Uint8Array(ab)
        view.set(message)
        dataChannel.send(ab)
    }
}

/**
 * ICE候補を追加する（SDP受信前の場合はキューに保存）
 * ICE candidate を追加。未受信 SDP がある場合はバッファへ退避。
 * @param candidate 追加するICE候補
 */
export const addCandidates = (candidate: RTCIceCandidate) => {
    if (hasReceivedSdp) addIceCandidate(candidate)
    else candidates.push(candidate)
}


/**
 * キューに保存されたICE候補をすべて処理し、SDPを受信済みとマークする
 */
const drainCandidate = () => {
    hasReceivedSdp = true;
    candidates.forEach((candidate) => addIceCandidate(candidate))
    candidates = [];
}

/**
 * PeerConnectionにICE候補を追加する
 * @param candidate 追加するICE候補
 */
export const addIceCandidate = (
    candidate: RTCIceCandidate
): void => {
    if (peerConnection) peerConnection.addIceCandidate(candidate)
    else console.error('PeerConnection does not exist!')
}

/**
 * ICE候補をWebSocket経由で送信する
 * @param candidate 送信するICE候補
 */
const sendIceCandidate = (candidate: RTCIceCandidate) => {
    if (!ws) {
        console.error('ws DOES NOT exist!');
        return;
    }
    console.log('---sending ICE candidate ---')
    const message = JSON.stringify({ type: 'candidate', ice: candidate })
    console.log('sending candidate=' + message)
    ws.send(message)
}

/**
 * HTMLVideoElementにMediaStreamを設定して再生する
 * エレメント指定になっているのは、複数の映像データが来るパターンがありえるため
 * @param element HTMLVideoElement
 * @param stream MediaStream
 */
const playVideo = (
    element: HTMLVideoElement,
    stream: MediaStream
) => {
    element.srcObject = stream
}

/**
 * 新しいRTCPeerConnectionを準備し、イベントハンドラーを設定する
 * @returns 設定済みのRTCPeerConnectionインスタンス
 */
const prepareNewConnection = async () => {
    const peer: RTCPeerConnection = new RTCPeerConnection(peerConnectionConfig)
    dataChannel = peer.createDataChannel("serial")
    if (isSafari()) {
        let tracks: MediaStreamTrack[] = [];
        peer.ontrack = (event: RTCTrackEvent) => {
            console.log('-- peer.ontrack()');
            tracks.push(event.track)
            // safari ã§å‹•ä½œã•ã›ã‚‹ãŸã‚ã«ã€ontrack ãŒç™ºç«ã™ã‚‹ãŸã³ã« MediaStream ã‚’ä½œæˆã™ã‚‹
            let mediaStream = new MediaStream(tracks);
            playVideo(remoteVideo as HTMLVideoElement, mediaStream);
        };
    } else {
        let mediaStream: MediaStream  = new MediaStream()
        playVideo(remoteVideo as HTMLVideoElement, mediaStream)
        peer.ontrack = (event: RTCTrackEvent) => {
            console.log('-- peer.ontrack()')
            mediaStream.addTrack(event.track)
        }
    }

    peer.onicecandidate = (event: RTCPeerConnectionIceEvent) => {
        console.log('-- peer.onicecandidate()')
        if (event.candidate) {
            console.log(event.candidate)
            sendIceCandidate(event.candidate)
        } else {
            console.log('empty ice event')
        }
    };

    peer.oniceconnectionstatechange = () => {
        console.log('-- peer.oniceconnectionstatechange()')
        console.log('ICE connection Status has changed to ' + peer.iceConnectionState)
        switch (peer.iceConnectionState) {
            case 'closed':
            case 'failed':
            case 'disconnected':
            break;
        }
    }
    peer.addTransceiver('video', {direction: 'recvonly'})
    peer.addTransceiver('audio', {direction: 'recvonly'})

    dataChannel.onmessage = function (event) {
        console.log("Got Data Channel Message:", new TextDecoder().decode(event.data))
    }
    
    return peer
}

/**
 * ブラウザの種類を判定する
 * @returns ブラウザ名（'edge', 'chrome', 'safari', 'opera', 'firefox'）またはundefined
 */
const browser = () => {
    const ua = window.navigator.userAgent.toLocaleLowerCase();
    if (ua.indexOf('edge') !== -1) {
        return 'edge';
    }
    else if (ua.indexOf('chrome')  !== -1 && ua.indexOf('edge') === -1) {
        return 'chrome';
    }
    else if (ua.indexOf('safari')  !== -1 && ua.indexOf('chrome') === -1) {
        return 'safari';
    }
    else if (ua.indexOf('opera')   !== -1) {
        return 'opera';
    }
    else if (ua.indexOf('firefox') !== -1) {
        return 'firefox';
    }
    return ;
}

/**
 * 現在のブラウザがSafariかどうかを判定する
 * @returns Safariの場合true、そうでなければfalse
 */
const isSafari = () => {
    return browser() === 'safari';
}

/**
 * SDPをWebSocket経由で送信する
 * @param sessionDescription 送信するセッション記述
 */
interface SessionDescriptionLike {
    type: RTCSdpType;
    sdp?: string;
}

const sendSdp = (sessionDescription: SessionDescriptionLike): void => {
    if (!ws) {
        console.error('ws DOES NOT exist!');
        return;
    }
    console.log('---sending sdp ---');
    const message: string = JSON.stringify(sessionDescription);
    console.log('sending SDP=' + message);
    ws.send(message);
}

/**
 * WebRTCのOfferを作成し、指定されたコーデックでフィルタリングして送信する
 */
export const makeOffer = async () => {
    peerConnection = await prepareNewConnection();
    try {
        const sessionDescription = await peerConnection.createOffer({
            'offerToReceiveAudio': true,
            'offerToReceiveVideo': true
        })
        console.log('createOffer() success in promise, SDP=', sessionDescription.sdp);
        switch (codec) {
            case 'H264':
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'VP8');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'VP9');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'AV1');
                break;
            case 'VP8':
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'H264');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'VP9');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'AV1');
                break;
            case 'VP9':
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'H264');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'VP8');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'AV1');
                break;
            case 'AV1':
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'H264');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'VP8');
                sessionDescription.sdp = removeCodec(sessionDescription.sdp, 'VP9');
                break;
        }
        await peerConnection.setLocalDescription(sessionDescription)
        console.log('setLocalDescription() success in promise')
        if (peerConnection.localDescription) {
            sendSdp(peerConnection.localDescription)
        } else {
            throw new Error('Local description is undefined')
        }
    } catch (error: any) {
        console.error('makeOffer() ERROR:', error)
    }
}

/**
 * WebRTCのAnswerを作成して送信する
 */
const makeAnswer = async () => {
    console.log('sending Answer. Creating remote session description...')
    if (!peerConnection) {
        console.error('peerConnection DOES NOT exist!')
        return
    }
    try {
        const sessionDescription = await peerConnection.createAnswer()
        console.log('createAnswer() success in promise')
        await peerConnection.setLocalDescription(sessionDescription)
        console.log('setLocalDescription() success in promise')
        if (peerConnection.localDescription) {
            sendSdp(peerConnection.localDescription)
        } else {
            throw new Error('Local description is undefined')
        }
    } catch (error: any) {
        console.error('makeAnswer() ERROR:', error)
    }
}

/**
 * リモートからのOfferを設定し、Answerを作成する
 * @param sessionDescription リモートからのOffer SDP
 */
export const setOffer = async (sessionDescription: RTCSessionDescription) => {
    if (peerConnection === undefined) {
        console.error('peerConnection already exists!');
        peerConnection = await prepareNewConnection();
    }

    peerConnection.onnegotiationneeded = async () => {
        try{
            if (peerConnection === undefined) return
            await peerConnection.setRemoteDescription(sessionDescription);
            console.log('setRemoteDescription(offer) success in promise');
            makeAnswer();
        }catch(error) {
            console.error('setRemoteDescription(offer) ERROR: ', error);
        }
    }
}

/**
 * リモートからのAnswerを設定する
 * @param sessionDescription リモートからのAnswer SDP
 */
export const setAnswer = async (sessionDescription: RTCSessionDescription) => {
    if (!peerConnection) {
        console.error('peerConnection DOES NOT exist!');
        return;
    }
    try {
        await peerConnection.setRemoteDescription(sessionDescription);
        console.log('setRemoteDescription(answer) success in promise');
        drainCandidate();
    } catch(error) {
        console.error('setRemoteDescription(answer) ERROR: ', error);
    }
}

/**
 * SDPから指定されたコーデックを削除する
 * @param orgsdp 元のSDP文字列
 * @param codec 削除するコーデック名
 * @returns フィルタリング後のSDP文字列
 */
const removeCodec = (
    orgsdp: string | undefined,
    codec: string
) => {
    interface SdpProcessor {
        (sdp: string | undefined): string | undefined;
    }

    const internalFunc: SdpProcessor = (sdp) => {
        const codecre: RegExp = new RegExp('(a=rtpmap:(\\d*) ' + codec + '\/90000\\r\\n)');
        const rtpmaps: RegExpMatchArray | null = (sdp as string).match(codecre);
        if (rtpmaps == null || rtpmaps.length <= 2) {
            return sdp;
        }
        const rtpmap: string = rtpmaps[2];
        let modsdp: string = (sdp as string).replace(codecre, "");

        const rtcpre: RegExp = new RegExp('(a=rtcp-fb:' + rtpmap + '.*\r\n)', 'g');
        modsdp = modsdp.replace(rtcpre, "");

        const fmtpre: RegExp = new RegExp('(a=fmtp:' + rtpmap + '.*\r\n)', 'g');
        modsdp = modsdp.replace(fmtpre, "");

        const aptpre: RegExp = new RegExp('(a=fmtp:(\\d*) apt=' + rtpmap + '\\r\\n)');
        const aptmaps: RegExpMatchArray | null = modsdp.match(aptpre);
        let fmtpmap: string = "";
        if (aptmaps != null && aptmaps.length >= 3) {
            fmtpmap = aptmaps[2];
            modsdp = modsdp.replace(aptpre, "");

            const rtppre: RegExp = new RegExp('(a=rtpmap:' + fmtpmap + '.*\r\n)', 'g');
            modsdp = modsdp.replace(rtppre, "");
        }

        let videore: RegExp = /(m=video.*\r\n)/;
        const videolines: RegExpMatchArray | null = modsdp.match(videore);
        if (videolines != null) {
            //If many m=video are found in SDP, this program doesn't work.
            let videoline: string = videolines[0].substring(0, videolines[0].length - 2);
            const videoelems: string[] = videoline.split(" ");
            let modvideoline: string = videoelems[0];
            videoelems.forEach((videoelem: string, index: number) => {
                if (index === 0) return;
                if (videoelem == rtpmap || videoelem == fmtpmap) {
                return;
                }
                modvideoline += " " + videoelem;
            })
            modvideoline += "\r\n";
            modsdp = modsdp.replace(videore, modvideoline);
        }
        return internalFunc(modsdp);
    }
    return internalFunc(orgsdp);
}

