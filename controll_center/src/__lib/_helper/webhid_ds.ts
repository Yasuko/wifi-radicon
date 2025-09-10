/**
 * DualSense/DualShock4 Controller WebHID Interface
 *
 * WebHID を使用して PS4/PS5 コントローラーとの通信を行うためのモジュール。
 * 主要なエクスポートは `init` で、状態更新時のコールバックを受け取って開始します。
 *
 * Original source: https://github.com/nsfm/dualsense-ts をベースに改変。
 */

/**
 * DualShock4コントローラーの接続インターフェースを定義する型
 */
type DualShock4Interface = {
    Disconnected: string,
    USB: 'usb' | 'bt',
    Bluetooth: 'bt' | 'usb'
}

/**
 * DualShock4コントローラーの接続インターフェース定数
 */
const DualShock4Interface = {
    /** 未接続状態 */
    Disconnected: 'none',
    /** USB接続 */
    USB: 'usb',
    /** Bluetooth接続 */
    Bluetooth: 'bt'
}

/**
 * WebHIDで認識するPS4/PS5コントローラーのベンダーフィルター
 * 公式Sony製コントローラーおよび各種サードパーティ製コントローラーを含む
 */
const VenderFilter = [
    // Official Sony Controllers
    { vendorId: 0x054C, productId: 0x0BA0 },
    { vendorId: 0x054C, productId: 0x05C4 },
    { vendorId: 0x054C, productId: 0x09CC },
    { vendorId: 0x054C, productId: 0x05C5 },
    // Razer Raiju
    { vendorId: 0x1532, productId: 0x1000 },
    { vendorId: 0x1532, productId: 0x1007 },
    { vendorId: 0x1532, productId: 0x1004 },
    { vendorId: 0x1532, productId: 0x1009 },
    // Nacon Revol
    { vendorId: 0x146B, productId: 0x0D01 },
    { vendorId: 0x146B, productId: 0x0D02 },
    { vendorId: 0x146B, productId: 0x0D08 },
    // Other third party controllers
    { vendorId: 0x0F0D, productId: 0x00EE },
    { vendorId: 0x7545, productId: 0x0104 },
    { vendorId: 0x2E95, productId: 0x7725 },
    { vendorId: 0x11C0, productId: 0x4001 },
    { vendorId: 0x0C12, productId: 0x57AB },
    { vendorId: 0x0C12, productId: 0x0E16 },
    { vendorId: 0x0F0D, productId: 0x0084 },
    //{ vendorId: 0x1356, productId: 0x2508 },
    { vendorId: 0x054C, productId: 0x09CC },
]

/**
 * Default / Initial State
 * @ignore
 */
const defaultState = {
    /** 接続インターフェース種別 */
    interface: DualShock4Interface.Disconnected,
    /** バッテリー残量（0-100%） */
    battery: 0,
    /** 充電中かどうか */
    charging: false,
    /** アナログ入力値 */
    axes: {
        /** 左スティック (-1.0 ～ 1.0) */
        leftStick: 0,
        /** 右スティック (-1.0 ～ 1.0) */
        rightStick: 0,
        /** 左スティックX軸（-1.0 ～ 1.0） */
        leftStickX: 0,
        /** 左スティックY軸（-1.0 ～ 1.0） */
        leftStickY: 0,
        /** 右スティックX軸（-1.0 ～ 1.0） */
        rightStickX: 0,
        /** 右スティックY軸（-1.0 ～ 1.0） */
        rightStickY: 0,
        /** L2トリガー（0.0 ～ 1.0） */
        l2: 0,
        /** R2トリガー（0.0 ～ 1.0） */
        r2: 0,
        /** 加速度センサーX軸 */
        accelX: 0,
        /** 加速度センサーY軸 */
        accelY: 0,
        /** 加速度センサーZ軸 */
        accelZ: 0,
        /** ジャイロセンサーX軸 */
        gyroX: 0,
        /** ジャイロセンサーY軸 */
        gyroY: 0,
        /** ジャイロセンサーZ軸 */
        gyroZ: 0
    },
    /** ボタン入力状態 */
    buttons: {
        /** STARTボタン */
        start: false,
        /** SELECTボタン */
        select: false,
        /** △ボタン */
        triangle: false,
        /** ○ボタン */
        circle: false,
        /** ×ボタン */
        cross: false,
        /** □ボタン */
        square: false,
        /** 方向パッド上 */
        dPadUp: false,
        /** 方向パッド右 */
        dPadRight: false,
        /** 方向パッド下 */
        dPadDown: false,
        /** 方向パッド左 */
        dPadLeft: false,
        /** L1ボタン */
        l1: false,
        /** L2ボタン */
        l2: false,
        /** L3ボタン（左スティック押し込み） */
        l3: false,
        /** R1ボタン */
        r1: false,
        /** R2ボタン */
        r2: false,
        /** R3ボタン（右スティック押し込み） */
        r3: false,
        /** OPTIONSボタン */
        options: false,
        /** SHAREボタン */
        share: false,
        /** PlayStationボタン */
        playStation: false,
        /** タッチパッドクリック */
        touchPadClick: false
    },
    /** タッチパッド情報 */
    touchpad: {
        /** タッチ座標のリスト */
        touches: []
    },
    /** タイムスタンプ */
    timestamp: -1
};

/**
 * DualSenseコントローラーの状態を表す型定義
 */
export type DualSenseStateType = typeof defaultState

/**
 * 現在のコントローラー状態
 */
let state: DualSenseStateType = defaultState;

/**
 * 接続されたHIDデバイス
 */
let device: any = null;

/**
 * 状態変更時に呼び出されるコールバック関数
 */
let callback: (
    state: DualSenseStateType,
    data: DataView
) => void = () => {};  

/**
 * WebHIDコントローラーの初期化を行う
 * @param _callback コントローラーの状態が変更された時に呼び出されるコールバック関数
 * @throws {Error} WebHIDがサポートされていない場合、または利用できない場合
 * @returns Promise<void>
 */
export const init = async (
    _callback: (state: DualSenseStateType, data: DataView) => void
) => {

    state = defaultState

    if (!('hid' in navigator) || !navigator.hid) {
        throw new Error('WebHID not supported by browser or not available.');
    }

    if (device && device.opened)
        return

    //const hoge = await navigator.hid.requestDevice({filters:[]})
    //console.log(hoge)

    const devices = await navigator.hid.requestDevice({
        filters: VenderFilter
    })
    device = devices[0]
    await device.open()

    callback = _callback;
    (device as HIDDevice).oninputreport = (e: HIDInputReportEvent) => processControllerReport(e);
}

/**
 * コントローラーからの入力レポートを処理する
 * HID Report を受信した際の処理。
 * 接続方式の判定や、Bluetooth 時のデータパースを行います。
 * @param report HIDデバイスからの入力レポート
 */
interface ControllerInputReportEvent {
    data: DataView;
    reportId: number;
    timeStamp: number;
}

const processControllerReport = (report: ControllerInputReportEvent): void => {
    const { data } = report;

    if (state.interface === DualShock4Interface.Disconnected) {
        // Blutooth接続
        state.interface = DualShock4Interface.Bluetooth;
        (device as HIDDevice).receiveFeatureReport(0x02);
        return;
    }
    state.timestamp = report.timeStamp;

    // Bluetooth Reports
    if (state.interface === DualShock4Interface.Bluetooth && report.reportId === 1) {
        updateState(new DataView(data.buffer, 0));
    }
}

/**
 * コントローラーの状態データを更新する
 * @param data コントローラーからの生データ（DataView形式）
 */
/**
 * 生の HID データから内部状態を更新し、必要であればコールバックを発火する。
 * @param data DataView 形式の入力レポート
 */
const updateState = (data: DataView) => {

    // Update thumbsticks
    state.axes.leftStickX = normalizeThumbstick(data.getUint8(0));
    state.axes.leftStickY = normalizeThumbstick(data.getUint8(1));
    state.axes.rightStickX = normalizeThumbstick(data.getUint8(2));
    state.axes.rightStickY = normalizeThumbstick(data.getUint8(3));
    // Update main buttons
    const buttons1 = data.getUint8(4);
    state.buttons.triangle = !!(buttons1 & 0x80);
    state.buttons.circle = !!(buttons1 & 0x40);
    state.buttons.cross = !!(buttons1 & 0x20);
    state.buttons.square = !!(buttons1 & 0x10);
    // Update D-Pad
    const dPad = buttons1 & 0x0F;
    state.buttons.dPadUp = dPad === 7 || dPad === 0 || dPad === 1;
    state.buttons.dPadRight = dPad === 1 || dPad === 2 || dPad === 3;
    state.buttons.dPadDown = dPad === 3 || dPad === 4 || dPad === 5;
    state.buttons.dPadLeft = dPad === 5 || dPad === 6 || dPad === 7;
    // Update additional buttons
    const buttons2 = data.getUint8(5);
    state.buttons.l1 = !!(buttons2 & 0x01);
    state.buttons.r1 = !!(buttons2 & 0x02);
    state.buttons.l2 = !!(buttons2 & 0x04);
    state.buttons.r2 = !!(buttons2 & 0x08);
    state.buttons.share = !!(buttons2 & 0x10);
    state.buttons.options = !!(buttons2 & 0x20);
    state.buttons.l3 = !!(buttons2 & 0x40);
    state.buttons.r3 = !!(buttons2 & 0x80);
    const buttons3 = data.getUint8(6);
    state.buttons.playStation = !!(buttons3 & 0x01);
    state.buttons.touchPadClick = !!(buttons3 & 0x02);
    // Update Triggers
    state.axes.l2 = normalizeTrigger(data.getUint8(7));
    state.axes.r2 = normalizeTrigger(data.getUint8(8));
    // Update battery level
    state.charging = !!(data.getUint8(29) & 0x10);
    if (state.charging) {
        state.battery = Math.min(Math.floor((data.getUint8(29) & 0x0F) * 100 / 11));
    }
    else {
        state.battery = Math.min(100, Math.floor((data.getUint8(29) & 0x0F) * 100 / 8));
    }
    // Update motion input
    state.axes.gyroX = data.getUint16(13);
    state.axes.gyroY = data.getUint16(15);
    state.axes.gyroZ = data.getUint16(17);
    state.axes.accelX = data.getInt16(19);
    state.axes.accelY = data.getInt16(21);
    state.axes.accelZ = data.getInt16(23);

    if (callback) callback(state, data);
}

/**
 * 接続されているHIDデバイスのベンダーIDを確認する（デバッグ用）
 * @returns Promise<void>
 */
/**
 * 接続中の HID デバイス (開発支援用)。
 * ベンダーIDをログに出力します。
 */
const checkVenderCode = async () => {
    // ベンダーID検出用の試験コード
    let _devices = await navigator.hid.getDevices()
    _devices.forEach((dev) => {
        console.log(`HID: ${dev.vendorId}`)
    })
}

/**
 * サムスティックの生の入力値を正規化する
 * @param input 生の入力値（0-255）
 * @param deadZone デッドゾーンの閾値（デフォルト: 0）
 * @returns 正規化された値（-1.0 ～ 1.0）
 */
/**
 * サムスティックの 0-255 入力値を -1..1 に正規化する。
 */
const normalizeThumbstick = (
    input: number,
    deadZone: number = 0
): number => {
    const rel = (input - 128) / 128;
    if (Math.abs(rel) <= deadZone)
        return 0;
    return Math.min(1, Math.max(-1, rel));
}

/**
 * トリガーの生の入力値を正規化する
 * @param input 生の入力値（0-255）
 * @param deadZone デッドゾーンの閾値（デフォルト: 0）
 * @returns 正規化された値（0.0 ～ 1.0）
 */
/**
 * トリガーの 0-255 入力値を 0..1 に正規化する。
 */
const normalizeTrigger = (
    input: number,
    deadZone: number = 0
): number => {
    return Math.min(1, Math.max(deadZone, input / 255));
}
