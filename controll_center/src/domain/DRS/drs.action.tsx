import { PayloadAction } from '@reduxjs/toolkit'
import { put, select, takeEvery } from 'redux-saga/effects'

// import type
import {
    ReturnError, ReturnSuccess, CamType
} from '@/src/definisions'


// import helper
import {
    callLEDOff, callLEDOn, callServo1Off, callServo1On, callSound1, callSound2
} from './helper/api.helper'
import {
    initializeMediaDevice, registerCallback, startListening, setVolumeThreshold,
    stopListening
} from './helper/drs.helper'
import { drsSend } from '../Control/helper/socket.helper'

// reducer


/** DRS ドメインの Root Saga 登録配列。*/
export const RootDRSAction = [
    takeEvery('DRSAction/led_on', led_on),
    takeEvery('DRSAction/led_off', led_off),
    takeEvery('DRSAction/servo1_on', servo1_on),
    takeEvery('DRSAction/servo1_off', servo1_off),
    takeEvery('DRSAction/sound1', sound1),
    takeEvery('DRSAction/sound2', sound2),

    // テスト用アクション
    takeEvery('DRSAction/test', test),
]

/** LED On アクション */
function* led_on() {
    yield callLEDOn()
}

/** LED Off アクション */
function* led_off() {
    yield callLEDOff()
}
/** サーボ1 On アクション */
function* servo1_on() {
    yield callServo1On()
}
/** サーボ1 Off アクション */
function* servo1_off() {
    yield callServo1Off()
}
/** サウンド1 再生 */
function* sound1() {
    yield callSound1()
}
/** サウンド2 再生 */
function* sound2() {
    yield callSound2()
}

let isTest = false;

/**
 * マイク入力音量のしきい値を監視し、一定を超えたら LED を点灯して数秒後に停止するテストアクション。
 */
function* test() {
    if (isTest) return; // すでにテスト中の場合は何もしない
    // マイク音量しきい値検知のテスト
    (async () => {
        await initializeMediaDevice();
        setVolumeThreshold(0.1); // 任意のしきい値
        registerCallback(async () => {
            isTest = true; // テスト中フラグを立てる
            console.log('音量しきい値を超えました');
            await drsSend('/led_on'); // LEDを点灯
            await sleep(10000); // 10秒待機
            //isTest = false; // テスト終了フラグを下ろす

            const canvas = document.getElementById('drs-audio-canvas') as HTMLCanvasElement | null;
            if (canvas) {
                stopListening(canvas); // リスニング停止
                console.log('リスニング停止');
            } else {
                console.warn('canvas要素が見つかりません');
            }
        });
        // canvas要素は仮にid="drs-audio-canvas"で取得
        const canvas = document.getElementById('drs-audio-canvas') as HTMLCanvasElement | null;
        if (canvas) {
            startListening(canvas);
        } else {
            console.warn('canvas要素が見つかりません');
        }
    })();
}

/** 指定ミリ秒待機するユーティリティ */
function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

