import {
    connection,
} from "@open-ayame/ayame-web-sdk"
import { defaultOptions } from "@open-ayame/ayame-web-sdk"
import { getConfig } from "@/config"
// NOTE: Older versions of @open-ayame/ayame-web-sdk may not export the Connection type.
// We avoid importing it directly to keep compatibility.


export type ConnectionOptionsType = {
    signalingKey: string
    signalingUrl: string
    roomIdPrefix: string
    roomName: string
    clientId: string
    video: boolean
    audio: boolean
    simulcast: boolean
    videoCodecType: 'VP8' | 'VP9' | 'H264' | 'AV1' | 'H265'
    audioCodecType: 'OPUS' | 'ISAC' | 'G722' | 'PCMU' | 'PCMA' | 'G729' | 'ILBC' | 'AAC' | 'HEAAC'
    iceServers: RTCIceServer[]
}

const ConnectionOptions: ConnectionOptionsType = {
    signalingKey: getConfig<string>("SIGNALING_KEY"),
    signalingUrl: getConfig<string>("SIGNALING_URL"),
    roomIdPrefix: getConfig<string>("ROOM_ID_PREFIX"),
    roomName: getConfig<string>("ROOM_NAME"),
    //clientId: getConfig<string>("CLIENT_ID"),
    clientId: crypto.randomUUID(),
    video: getConfig<boolean>("VIDEO"),
    audio: getConfig<boolean>("AUDIO"),
    simulcast: getConfig<boolean>("SIMULCAST"),
    videoCodecType: getConfig<string>("VIDEO_CODEC_TYPE") as 'VP8' | 'VP9' | 'H264' | 'AV1' | 'H265',
    audioCodecType: getConfig<string>("AUDIO_CODEC_TYPE") as 'OPUS' | 'ISAC' | 'G722' | 'PCMU' | 'PCMA' | 'G729' | 'ILBC' | 'AAC' | 'HEAAC',
    iceServers: [
        {
            urls: getConfig<string>("ICE_SERVERS"),
        },
    ],
}

export type StatusViewElementType = {
    roomId: HTMLSpanElement | string
    roomName: HTMLSpanElement | string
    clientId: HTMLSpanElement | string
    connectionState: HTMLSpanElement | string
    remoteVideo: HTMLVideoElement | string
    localVideo: HTMLVideoElement | string
}

const StatusViewElement: StatusViewElementType = {
    roomId: '',
    roomName: '',
    clientId: '',
    connectionState: '',
    // 既定で id="video" の要素を参照する
    remoteVideo: 'video',
    localVideo: '',
}

const debug = true;
const options = defaultOptions;

let conn: any | null = null;

export const setOptions = (options: ConnectionOptionsType) => {
    Object.assign(ConnectionOptions, options);
}

export const setElements = (elements: StatusViewElementType) => {
    Object.assign(StatusViewElement, elements);
}



export const setStatusDOM = (
    roomId: string,
    roomName: string,
    clientId: string,
) => {
    const roomIdElement = document.querySelector(
        "#room-id",
    ) as HTMLSpanElement;
    if (roomIdElement) {
        roomIdElement.textContent = roomId;
    }

    const roomNameElement = document.querySelector(
        "#room-name",
    ) as HTMLSpanElement;
    if (roomNameElement) {
        roomNameElement.textContent = roomName;
    }

    const clientIdElement = document.querySelector(
        "#client-id",
    ) as HTMLSpanElement;
    if (clientIdElement) {
        clientIdElement.textContent = clientId;
    }
}

export const connect = () => {
    if (conn !== null) {
        console.log('Ayame connection is already established')
        return
    }

    options.clientId = ConnectionOptions.clientId
    options.signalingKey = ConnectionOptions.signalingKey

    const roomId = `${ConnectionOptions.roomIdPrefix}${ConnectionOptions.roomName}`
    conn = connection(ConnectionOptions.signalingUrl, roomId, options, debug)

    loadViewer()

    addListenner()
    addStream()
}

export const disconnect = () => {
    if (!conn) {
        console.log('Ayame connection is not established')
        return
    }
    conn.disconnect()
}

const addStream = () => {
    if (!conn) return
    
    conn.on("addstream", (event: any) => {
            const remoteVideoElement = document.getElementById(
                "video",
            ) as HTMLVideoElement;
            if (remoteVideoElement) {
                remoteVideoElement.srcObject = event.stream;
            }
        });
}


const addListenner = () => {
    if (!conn) return
    
    // WebRTC が確立したら connection-state に pc.connectionState 反映する
    conn.on("open", (event: Event) => {
        if (!conn) {
            return;
        }
        const pc = conn.peerConnection;
        if (pc) {
            pc.onconnectionstatechange = (event: Event) => {
            const connectionStateElement = document.getElementById(
                "connection-state",
            ) as HTMLSpanElement;
                if (connectionStateElement) {
                    // data- に connectionState を追加する
                    connectionStateElement.dataset.connectionState = pc.connectionState;
                }
            };
        }
        });
    
        conn.on("disconnect", (event: Event) => {
        if (!conn) {
            return;
        }
        conn = null;
    
        const remoteVideoElement = document.getElementById(
            "remote-video",
        ) as HTMLVideoElement;
            if (remoteVideoElement) {
                remoteVideoElement.srcObject = null;
            }
        });
    
        conn.connect(null);
}

const loadViewer = () => {
    const keys = Object.keys(StatusViewElement) as Array<keyof StatusViewElementType>
    for (const key of keys) {
        const value = StatusViewElement[key]
        if (typeof value === 'string' && value !== '') {
            const el = document.getElementById(value)
            if (!el) continue

            if (key === 'remoteVideo' || key === 'localVideo') {
                StatusViewElement[key] = el as HTMLVideoElement
            } else {
                StatusViewElement[key] = el as HTMLSpanElement
            }
        }
    }
}