import { Dispatch, PayloadAction, createSlice } from '@reduxjs/toolkit'
import { CamFormType, initialCam } from './__type.cam'

export interface CamFormPropsInterface {
    CamForm? : CamFormType
    dispatch?   : Dispatch
}
export type CamFormInterface = CamFormType
export const initialState: CamFormInterface = initialCam

const slice = createSlice({
    name: 'DRSForm',
    initialState,
    reducers: {
        set: (
            state: CamFormInterface,
            action: PayloadAction<CamFormInterface>
        ) => {
            return action.payload
        },
        update: (
            state: CamFormInterface,
            action: PayloadAction<Partial<CamFormInterface>>
        ) => {
            return Object.assign({}, state, {
                Cam: {
                    ...state.Cam,
                    ...action.payload.Cam
                }
            })
        },
        reset: () => {
            return initialState
        }
    }
})

export default slice.reducer
