import {
    CamType
} from '@/src/definisions'


/**********************************
 * CamForm
 *********************************/
export type CamFormType = {
    Cam: CamType
}

export const initialCam: CamFormType = {
    Cam: {
        width: 640,
        height: 480,
        fps: 30,
        format: 'h264',
        quality: 0,
        power: false,
    }
}
