import { ControllReducer } from "@/src/domain/Control/index.reducers"
import { CamReducer} from '@/src/domain/Cam/index.reducers'

export const reducer = {
    ...ControllReducer,
    ...CamReducer
}
