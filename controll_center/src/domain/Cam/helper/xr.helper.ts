import {
    isIPhone,
    isAndroid
} from './vender.helper'

/**
 * @file XR 表示の初期化および操作用ヘルパー。
 *
 * 画面サイズからスケールを算出し、カメラ・レンダラー・コントロール・スフィアの
 * 各種パラメータを設定してパノラマ表示を初期化します。また、外部から視点角度の変更や
 * アニメーションの停止を行う関数を提供します。
 */
import {
    init,
    setCameraAngle,
    setCameraPosition,
    setCameraSpec,
    setControlsSpec,
    setRendererSpec,
    setScreenSize,
    setSphereSpec,
    stopAnimation
} from '@/src/__lib/panorama.service'

/**
 * カメラのオイラー角（ラジアン想定）。
 */
export type EulerAngles = {
    x: number // X 軸回りの回転角（ラジアン）
    y: number // Y 軸回りの回転角（ラジアン）
    z: number // Z 軸回りの回転角（ラジアン）
}

/**
 * XR/パノラマ表示の初期化を行います。
 *
 * 1. 画面サイズを設定
 * 2. 基準解像度（1980x1020）に対するスケールを計算
 * 3. スケールに応じてカメラ、レンダラー、コントロール、スフィアを設定
 * 4. 最後に `init()` を呼び出して描画を開始
 *
 * @returns 表示モードを示す数値。iPhone の場合は 1（VR 表示モード）、それ以外は 0（通常表示）。
 */
export const XR = (): number => {
    /** 基準解像度の幅（px）。スケーリング計算の基準。 */
    const baseWidth = 1980
    /** 基準解像度の高さ（px）。スケーリング計算の基準。 */
    const baseHeight = 1020
    /** 実際のビューポート幅（SSR 時は基準値を使用）。 */
    const width = typeof window !== 'undefined' ? window.innerWidth : baseWidth
    /** 実際のビューポート高さ（SSR 時は基準値を使用）。 */
    const height = typeof window !== 'undefined' ? window.innerHeight : baseHeight
    /** VRモードを有効にするか判定 */
    const viewMode = isIPhone() ? 1 : 0

    setScreenSize({
        width,
        height
    })

    /**
     * 画面サイズに応じたスケール（縦横どちらにも収まる最小比率）。
     * 値が大きいほど画角（FOV）は小さくなり、near/far はスケールに合わせて相対調整されます。
     */
    const scale = Math.min(width / baseWidth, height / baseHeight)

    setCameraSpec({
        fov: 72 / scale,
        near: 0.1 / scale,
        far: 500 / scale
    })
    setCameraPosition({
        x: -0.1,
        y: 0.6,
        z: 5
    })
    setRendererSpec({
        clearColor: 0x000000,
        videoTarget: 'video',
        videoMode: viewMode,
        xrViewTarget1: 'xr_view1',
        xrViewTarget2: 'xr_view2',
        panoramaViewTarget: 'panorama_view'
    })
    setControlsSpec({
        enablePan: false,
        enableRotate: true,
        enableZoom: false,
        rotateSpeed: -0.2
    })
    setSphereSpec({
        radius: 400,
        widthSegments: 80,
        heightSegments: 60,
    })

    init()

    return viewMode
}

/**
 * カメラの視点角度を変更します。
 *
 * @param angle 設定するオイラー角（ラジアン）。x, y, z の順。
 */
export const changeAngle = (
    angle: EulerAngles
): void => {
    setCameraAngle(
        angle.x,
        angle.y,
        angle.z,
        false
    )
}


/**
 * アニメーションループを停止します。
 *
 * @returns なし
 */
export const stop = (): void => {
    stopAnimation()
}





