import { PayloadAction } from '@reduxjs/toolkit'
import { put, select, takeEvery } from 'redux-saga/effects'

// import type

// import helper
import {
    controlDispatch,
    ds4Test
} from './helper/controll.helper'
import { socketTest, drsSend } from './helper/socket.helper'

// reducer

/**
 * Control ドメインの Root Saga 登録配列。
 */
export const RootControlAction = [
    takeEvery('ControlAction/callControl', callControl),
    takeEvery('ControlAction/callDRS', callDRS),

    // テスト用アクション
    takeEvery('ControlAction/dsTest', dsTest),
    takeEvery('ControlAction/wsTest', wsTest),
    takeEvery('ControlAction/wsSend', wsSend),
]

/**
 * コントロールの初期化処理を行う
 * 成否はコンソールへログ出力。
 */
function* callControl(

): any {
    const r = yield controlDispatch()
    if (r.status) {
        console.log('success')
    } else {
        console.log('error')
    }
}

/**
 * DRS エンドポイント呼び出しを行う
 * @param val 実行するエンドポイント識別子
 */
function* callDRS(
    val: PayloadAction<string>
): any {
    const r = yield drsSend(val.payload)
    if (r.status) {
        console.log('success')
    } else {
        console.log('error')
    }
}

// テスト用アクション
/**
 * DualSense デバイステストを行う
 */
function* dsTest(
    val: PayloadAction<any>
): any {
    const r = ds4Test()
}


/**
 * WebSocket 接続テストを行う
 */
function* wsTest(
    val: PayloadAction<any>
): any {
    const r = yield socketTest()
}

/**
 * WebSocket 送信テストを行う
 */
function* wsSend(
    val: PayloadAction<any>
): any {
    //const r = yield socketSend()
}