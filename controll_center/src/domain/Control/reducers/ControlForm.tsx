import { Dispatch, PayloadAction, createSlice } from '@reduxjs/toolkit'
import { ControlFormType, initialControl } from './__type.controll'

export interface ControllFormPropsInterface {
    ControlForm? : ControlFormType
    dispatch?   : Dispatch
}
export type ControlFormInterface = ControlFormType
export const initialState: ControlFormInterface = initialControl

const slice = createSlice({
    name: 'ControlForm',
    initialState,
    reducers: {
        set: (
            state: ControlFormInterface,
            action: PayloadAction<ControlFormInterface>
        ) => {
            return action.payload
        },
        updateButton: (
            state: ControlFormInterface,
            action: PayloadAction<Partial<ControlFormInterface>>
        ) => {
            return Object.assign({}, state, {
                Control: {
                    ...state.Control,
                    ...action.payload.Control
                }
            })
        },
        updateAxis: (
            state: ControlFormInterface,
            action: PayloadAction<Partial<ControlFormInterface>>
        ) => {
            return Object.assign({}, state, {
                Control: {
                    ...state.Control,
                    ...action.payload.Control
                }
            })
        },
        reset: () => {
            return initialState
        }
    }
})

export default slice.reducer
