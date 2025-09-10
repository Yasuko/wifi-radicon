const config = {
    // WebSocket server URL
    WebSocket: "Your WebSocket Server URL",
    // DRS API URL
    DRSApiUrl: "Your DRS API URL",

    // Ayame Signaling server URL
    SIGNALING_KEY: "Your Signaling Key",
    SIGNALING_URL: "Your Signaling URL",
    ROOM_ID_PREFIX: "Your Room ID Prefix",
    ROOM_NAME: "Your Room Name",
    CLIENT_ID: crypto.randomUUID(),
    VIDEO: true,
    AUDIO: false,
    SIMULCAST: true,
    VIDEO_CODEC_TYPE: "VP8",
    AUDIO_CODEC_TYPE: "OPUS",
    ICE_SERVERS: 'stun:stun.l.google.com:19302',

    // Bluetooth Service UUID
    SERVICE_UUID: "Your Bluetooth Service UUID",
    CHARACTERISTIC_UUID: "Your Bluetooth Characteristic UUID",

}

const getConfig = <T>(key: keyof typeof config): T => config[key] as T;
export { getConfig };
