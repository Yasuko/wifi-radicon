import { put, select, takeEvery } from 'redux-saga/effects'

// import type


// import helper
import {
    initializeCam,
    connectCam
} from './helper/cam.helper'
import { positionTest } from './helper/position.helper'

// reducer


// Root Saga登録配列
/** Cam ドメインの Root Saga 登録配列。*/
export const RootCamAction = [
    takeEvery('CamAction/initialize', initialize),
    takeEvery('CamAction/play', play),
    takeEvery('CamAction/position', position),

    // テスト用アクション
    takeEvery('CamAction/test', test),
]

/** WebRTC の初期化 (video 要素の紐付け)。*/
function* initialize() {
    console.log('initialize')
    const video = document.getElementById('remote-video') as HTMLVideoElement
    initializeCam(video)
}

/** WebRTC 接続開始。*/
function* play() {
    console.log('play')
    connectCam()
}

/** テスト用アクション。*/
function* test() {
    console.log('test')
}

/** 位置情報テスト開始。*/
function* position() {
    positionTest()
}