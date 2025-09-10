import { all } from 'redux-saga/effects'

import { RootControlAction } from '../domain/Control/control.action'
import { RootCamAction } from '../domain/Cam/cam.action'
import { RootDRSAction } from '../domain/DRS/drs.action';

export default function* rootSaga() {
    yield all([
        ...RootCamAction,
        ...RootControlAction,
        ...RootDRSAction,
    ]);
}
