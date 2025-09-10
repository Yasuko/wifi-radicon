/**
 * DeviceMotion の値を購読し、
 * 1) デバッグ用に DOM へ値を表示し、
 * 2) パノラマカメラの角度へ反映するヘルパー。
 *
 * 依存関係:
 * - execDeviceMotion: デバイスモーションの購読開始/停止を担うサービス関数
 * - setCameraAngle: 角度 (beta/alpha/gamma) をカメラへ適用するサービス関数
 */
import {
    execDeviceMotion,
    PositionType
} from '@/src/__lib/acceleration.service'

import {
    setCameraAngle,
} from '@/src/__lib/panorama.service'

/**
 * PositionType: デバイスモーションのスナップショット。
 * - acceleration: x/y/z の加速度 (m/s^2)
 * - gravity: x/y/z の重力加速度成分 (m/s^2)
 * - rotate: alpha/yaw, beta/pitch, gamma/roll (deg)
 */

/**
 * デバイスモーション監視を開始するテスト用エントリポイント。
 * イベント受信ごとに内部の `positionDevelop` が呼ばれます。
 *
 * @returns 監視開始の非同期完了 (副作用のみ)
 */
export const positionTest = async (): Promise<void> => {
    execDeviceMotion(positionDevelop)
}

/**
 * デバイスモーションの値を受け取り、
 * - DOM 上のデバッグ要素へ最新値を表示し、
 * - 回転角 (beta/alpha/gamma) を取り出してカメラ角度へ反映します。
 *
 * @param position 計測値 (加速度・重力・回転角を含む)
 * @returns なし
 */
const positionDevelop = (position: PositionType): void => {
    console.log(position)
    /** デバッグログ表示用の要素 (#position_log) */
    const log = document.getElementById('position_log')
    /** 加速度 x 表示先 (#x_1) */
    const _x1 = document.getElementById('x_1')
    /** 加速度 y 表示先 (#y_1) */
    const _y1 = document.getElementById('y_1')
    /** 加速度 z 表示先 (#z_1) */
    const _z1 = document.getElementById('z_1')

    /** 重力 x 表示先 (#gx_2) */
    const _x2 = document.getElementById('gx_2')
    /** 重力 y 表示先 (#gy_2) */
    const _y2 = document.getElementById('gy_2')
    /** 重力 z 表示先 (#gz_2) */
    const _z2 = document.getElementById('gz_2')

    // log!.innerHTML = JSON.stringify(position)

    // 加速度を少数第6位で丸めて表示
    _x1!.innerHTML = String(Math.floor(Number(position.acceleration.x) * 1000000) / 1000000)
    _y1!.innerHTML = String(Math.floor(Number(position.acceleration.y) * 1000000) / 1000000)
    _z1!.innerHTML = String(Math.floor(Number(position.acceleration.z) * 1000000) / 1000000)

    // 重力加速度成分を少数第6位で丸めて表示
    _x2!.innerHTML = String(Math.floor(Number(position.gravity.x) * 1000000) / 1000000)
    _y2!.innerHTML = String(Math.floor(Number(position.gravity.y) * 1000000) / 1000000)
    _z2!.innerHTML = String(Math.floor(Number(position.gravity.z) * 1000000) / 1000000)

    // 回転角 (beta/alpha/gamma) を取り出し、null 文字列のガードを挟んで数値化
    calcAngle(
        (position.rotate.beta === 'null') ? 0 : Number(position.rotate.beta),
        (position.rotate.alpha === 'null') ? 0 : Number(position.rotate.alpha),
        (position.rotate.gamma === 'null') ? 0 : Number(position.rotate.gamma),
    )

}

/**
 * 角度値をパノラマサービスへ適用する薄いラッパー。
 *
 * @param x beta (pitch) 角度 [deg]
 * @param y alpha (yaw) 角度 [deg]
 * @param z gamma (roll) 角度 [deg]
 * @returns なし
 */
const calcAngle = (x: number, y: number, z: number): void => {
    setCameraAngle(
        x,
        y,
        z,
        false,
    )
}

