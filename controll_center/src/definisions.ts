/**
 * 成功レスポンスの型。
 * @template T メッセージの型
 */
 export type ReturnSuccess<T> = {
    status: true
    message: T
}

/** エラーレスポンスの型。*/
export type ReturnError = {
    status: false
    message: string
}

/**
 * コントローラ入力の集約データ。
 */
export type ControlType = {
    up: boolean,
    down: boolean,
    left: boolean,
    right: boolean,
    left_stick_x: number,
    left_stick_y: number,
    left_stick: boolean,
    right_stick_x: number,
    right_stick_y: number,
    right_stick: boolean,
    triangle: boolean,
    circle: boolean,
    cross: boolean,
    square: boolean,
    l1: boolean,
    l2: boolean,
    l3: boolean,
    r1: boolean,
    r2: boolean,
    r3: boolean,
    left_axes: number,
    right_axes: number,
    start: boolean,
    select: boolean,
}

/**
 * カメラ設定の型。
 */
export type CamType = {
    width: number,
    height: number,
    fps: number,
    format: 'jpeg' | 'mjpeg' | 'h264',
    quality: number,
    power: boolean,
}

/**
 * モータ制御の型。
 */
export type MotorType = {
    motor1_p1: number,
    motor1_p2: number,
    motor1_pwm: number,
    motor2_p1: number,
    motor2_p2: number,
    motor2_pwm: number,
    motor_power: number,
}


/**
 * DRS の設定/状態 (未定義フィールド)。
 */
export type DRSType = {
    
}