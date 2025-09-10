/**
 * 加速度表示用のHTML要素IDを保持するオブジェクト
 */
const ViewTarget = {
    x: 'acceleration_x_value',
    y: 'acceleration_y_value',
    z: 'acceleration_z_value'
}

/**
 * デバイスの加速度・重力・回転情報を保持する型
 */
export type PositionType = {
    acceleration: {x: string, y: string, z: string},
    gravity: {x: string, y: string, z: string},
    rotate: {alpha: string, beta: string, gamma: string}
}

/**
 * 加速度値を画面に表示するかどうかのフラグ
 */
let showFlag = false
/**
 * 加速度取得時に呼ばれるコールバック関数
 */
let successCallBack = (position: PositionType): void => {}

/**
 * デバイスの加速度・重力・回転情報を取得し、コールバックで返す
 * @param callback 取得したPositionTypeを受け取るコールバック関数
 */
export const execDeviceMotion = (
    callback: (position: PositionType) => void
) => {
    successCallBack = callback

    if (DeviceMotionEvent !== undefined) {
        // iOS13以降の場合、DeviceMotionEvent.requestPermissionが存在する
        if('requestPermission' in DeviceMotionEvent) {
            interface DeviceMotionEventPermissionStatic {
                requestPermission: () => Promise<DeviceMotionPermission>;
            }

            type DeviceMotionPermission = 'granted' | 'denied';

            (DeviceMotionEvent as unknown as DeviceMotionEventPermissionStatic)
                .requestPermission()
                .then((permissionState: DeviceMotionPermission) => {
                    //LT!.innerHTML = permissionState
                    if (permissionState === 'granted') {
                        deviceMotionEventWatch()
                    }
                })
                .catch(console.error as (reason?: unknown) => void)
        // iOS13以前の場合、DeviceMotionEvent.requestPermissionが存在しない
        // そのため、そのままdeviceMotionEventWatchを実行する
        // Apple製品以外の場合、そのままdeviceMotionEventWatchを実行する
        } else {
            deviceMotionEventWatch()
        }
    } else {
        alert('DeviceMotionEvent.requestPermission is not found')
    }
}

/**
 * devicemotionイベントを監視し、加速度・重力・回転情報を取得する
 */
const deviceMotionEventWatch = () => {
    window.addEventListener("devicemotion", function (event) {
        if (!event.accelerationIncludingGravity) {
            alert('event.accelerationIncludingGravity is null');
            return;
        }
        const { x, y, z } = getAccelerationValue(event.accelerationIncludingGravity)
        const { x: x2, y: y2, z: z2 } = getAccelerationValue(event.acceleration)
        const { alpha, beta, gamma } = getRotateValue(event.rotationRate)

        if (showFlag) {
            statusView(String(x), String(y), String(z))
        }

        successCallBack({
            acceleration: {x: x, y: y, z: z},
            gravity: {x: x2, y: y2, z: z2},
            rotate: {alpha: alpha, beta: beta, gamma: gamma}
        })
    })
}

/**
 * 加速度値をHTML要素に表示する
 * @param x x軸加速度
 * @param y y軸加速度
 * @param z z軸加速度
 */
const statusView = (
    x: string,
    y: string,
    z: string
) => {
    const xView = document.getElementById(ViewTarget.x)
    const yView = document.getElementById(ViewTarget.y)
    const zView = document.getElementById(ViewTarget.z)

    if (xView) xView.innerHTML = x
    if (yView) yView.innerHTML = y
    if (zView) zView.innerHTML = z
}


/**
 * 加速度値を取得し、iPhone/iPadの場合は符号を反転する
 * @param value DeviceMotionEventAccelerationオブジェクト
 * @returns x, y, zの加速度値（文字列）
 */
const getAccelerationValue = (
    value: DeviceMotionEventAcceleration | null
): {
    x: string,
    y: string,
    z: string
} => {
    if (value === null) return { x: 'null', y: 'null', z: 'null' }

    if (isIPhone() || isIPad()) {
        return {
            x: (value.x === null ) ? 'null' :  String(value.x * -1),
            y: (value.y === null ) ? 'null' :  String(value.y * -1),
            z: (value.z === null ) ? 'null' :  String(value.z * -1)
        }
    }

    return {
        x: (value.x === null ) ? 'null' :  String(value.x),
        y: (value.y === null ) ? 'null' :  String(value.y),
        z: (value.z === null ) ? 'null' :  String(value.z)
    }
}

/**
 * 回転情報を取得する
 * @param value DeviceMotionEventRotationRateオブジェクト
 * @returns alpha, beta, gammaの回転値（文字列）
 */
const getRotateValue = (
    value: DeviceMotionEventRotationRate  | null
): {
    alpha: string,
    beta: string,
    gamma: string
} => {
    if (value === null) return { alpha: 'null', beta: 'null', gamma: 'null' }

    return {
        alpha: (value.alpha === null ) ? 'null' :  String(value.alpha),
        beta: (value.beta === null ) ? 'null' :  String(value.beta),
        gamma: (value.gamma === null ) ? 'null' :  String(value.gamma)
    }
}

/**
 * 実行環境がiPhoneか判定する
 * @returns iPhoneの場合true
 */
const isIPhone = () => {
    return /iPhone/.test(navigator.userAgent)
}

/**
 * 実行環境がiPadか判定する
 * @returns iPadの場合true
 */
const isIPad = () => {
    return /Macintosh/.test(navigator.userAgent)
}
