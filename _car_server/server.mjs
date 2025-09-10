#!/usr/bin/env zx

const socket = require('./__lib/socket_server2.service')
const control = require('./domain/control/control.helper')
const endpoint = require('./domain/control/endpoint.helper')
const path = require('path')
const dotenv = require('dotenv')

// .env を読み込む（server ディレクトリ直下を想定）
dotenv.config({ path: path.join(__dirname, '.env') })

// 必要な環境変数を取得
const AYANEO_ROOM = process.env.AYANEO_ROOM
const AYANEO_SIGNARING_KEY = process.env.AYANEO_SIGNARING_KEY
const DRS_URL = process.env.DRS_URL
const KEY_PATH = process.env.key
const CERT_PATH = process.env.cert

// 値がなければ中断（不足項目を列挙）
const missingEnv = [
    ['AYANEO_ROOM', AYANEO_ROOM],
    ['AYANEO_SIGNARING_KEY', AYANEO_SIGNARING_KEY],
    ['DRS_URL', DRS_URL],
    ['key', KEY_PATH],
    ['cert', CERT_PATH],
].filter(([name, value]) => !value).map(([name]) => name)

if (missingEnv.length > 0) {
    console.error('[ERROR] .env の設定漏れがあります。以下のキーを設定してください:', missingEnv.join(', '))
    process.exit(1)
}

const keys = {
    key: KEY_PATH,
    cert: CERT_PATH
}

let drs = false

const setup = async () => {
    
    //
    socket.setCerts(keys.key, keys.cert)
    
    await control.setup()

    socket.setNext(
        async (data) => {
            if (data.task === 'ctrl') {
                control.control(data.button, drs)
            }
            if (data.task === 'drs' && drs === false) {
                drs = true
                endpoint.drsControl()

                setTimeout(() => {
                    drs = false
                }, 10000)
            }
            if (data.task === 'reset') {
                drs = false
            }
        },
        'other'
    )
    return this
}

const listen_start = () => {
    socket.start()
}

console.log('Start listen initialization....')
await setup()
console.log('Start listen....')
listen_start()

await $`sudo /momo --no-audio-device ayame --signaling-url wss://ayame-labo.shiguredo.app/signaling --room-id ${AYANEO_ROOM} --signaling-key ${AYANEO_SIGNARING_KEY} `;