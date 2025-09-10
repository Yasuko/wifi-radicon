/**
 * ハードウェア制御用エンドポイントを HTTP で呼び出すためのヘルパー群。
 * DRS のデモ用シーケンスを簡単に実行するためのオーケストレーションも提供します。
 *
 * @module server/domain/control/endpoint.helper
 */

/**
 * 論理的なジョブ名とデバイスのエンドポイントパスの対応表。
 * @typedef {Object} EndpointsMap
 * @property {string} led_on LED を点灯するためのパス
 * @property {string} led_off LED を消灯するためのパス
 * @property {string} servo_on SERVO1 をオンにするためのパス
 * @property {string} servo_off SERVO1 をオフにするためのパス
 * @property {string} sound1 サウンド1を再生するためのパス
 * @property {string} sound2 サウンド2を再生するためのパス
 * @property {string} sound_stop サウンドを停止するためのパス
 */

/**
 * {@link jobController} が受け付けるジョブ名。
 * @typedef {'led_on'|'led_off'|'servo_on'|'servo_off'|'sound1'|'sound2'|'sound_stop'} JobName
 */

// fetchを使って各エンドポイントを呼び出すヘルパー
/**
 * デバイス API のベース URL。
 * 末尾のスラッシュを含みます。
 * @type {string}
 */
const BASE_URL = process.env.DRS_URL;

/**
 * 論理コマンドから実際のエンドポイントパスへのマッピング。
 * @type {EndpointsMap}
 */
const endpoints = {
    led_on: 'LED_ON',
    led_off: 'LED_OFF',
    servo_on: 'SERVO1_ON',
    servo_off: 'SERVO1_OFF',
    sound1: 'PLAY_SOUND1',
    sound2: 'PLAY_SOUND2',
    sound_stop: 'STOP_SOUND',
};

/**
 * HTTP GET でデバイスのエンドポイントを呼び出し、レスポンス文字列を返します。
 *
 * @param {string} endpoint {@link BASE_URL} に連結する相対パス
 * @returns {Promise<string>} レスポンス本文（テキスト）
 * @throws {Error} HTTP レスポンスが OK（2xx）でない場合
 */
async function callEndpoint(endpoint) {
    const url = BASE_URL + endpoint;
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) {
        throw new Error(`Request failed: ${res.status}`);
    }
    return res.text();
}

/**
 * 論理的なジョブ名を対応するエンドポイントへ解決して呼び出します。
 *
 * @param {JobName} job 論理ジョブ名（{@link EndpointsMap} を参照）
 * @returns {Promise<string>} デバイスからのレスポンス文字列
 * @throws {Error} 未知のジョブ名が指定された場合、またはリクエストに失敗した場合
 */
async function jobController(job) {
    const endpoint = endpoints[job];
    if (!endpoint) {
        throw new Error('Unknown job: ' + job);
    }
    return callEndpoint(endpoint);
}

/**
 * DRS 制御のデモ用シーケンス。
 *
 * デモ目的で、遅延を挟みながら一連のエンドポイント呼び出しを実行します。
 * 例外は関数内で捕捉され、ログに出力されます。
 *
 * 注意: 最後のログメッセージは「sound stop」を参照していますが、コード上は `servo_off` を呼び出しています。
 * 意図的なものか矛盾かは要確認で、必要に応じて調整してください。
 *
 * @returns {Promise<void>} シーケンス完了時に解決します。
 */
async function drsControl() {
    try {
        console.log('DRS control started');

        console.log('Calling LED ON endpoint');
        await callEndpoint(endpoints.led_on);
        console.log('sound1 endpoint called');
        await callEndpoint(endpoints.sound1);
        await sleep(2000);
        console.log('Calling LED OFF endpoint');
        await callEndpoint(endpoints.led_off);
        await sleep(1000);
        console.log('Calling servo ON endpoint');
        await callEndpoint(endpoints.servo_on);
        console.log('Calling sound2 endpoint');
        await callEndpoint(endpoints.sound2);
        await sleep(10000);
        console.log('Calling sound stop endpoint');
        await callEndpoint(endpoints.servo_off);
    } catch (error) {
        console.error('Error in drsControl:', error);
    }
}

/**
 * 指定した時間だけ待機します。
 *
 * @param {number} ms 待機するミリ秒
 * @returns {Promise<void>} 指定時間経過後に解決します。
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * このヘルパーモジュールの公開 API。
 *
 * @type {{
 *   callEndpoint: (endpoint: string) => Promise<string>,
 *   jobController: (job: JobName) => Promise<string>,
 *   drsControl: () => Promise<void>
 * }}
 */
module.exports = {
    callEndpoint,
    jobController,
    drsControl,
};
