import {
    ControlType
} from '@/src/definisions'

/**********************************
 * Digest
 *********************************/
export type ControlFormType = {
    Control: ControlType
}

export const initialControl: ControlFormType = {
    Control: {
        up: false,
        down: false,
        left: false,
        right: false,
        left_stick_x: 0,
        left_stick_y: 0,
        left_stick: false,
        right_stick_x: 0,
        right_stick_y: 0,
        right_stick: false,
        triangle: false,
        circle: false,
        cross: false,
        square: false,
        l1: false,
        l2: false,
        l3: false,
        r1: false,
        r2: false,
        r3: false,
        left_axes: 1,
        right_axes: 1,
        start: false,
        select: false,
    }
}
