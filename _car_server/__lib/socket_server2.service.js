const ws = require('ws')
const fs = require('fs')
const https = require('https')

let certs = {
    key: '',
    cert: '',
}

let server = null
let port   = 8800
//const app = express()
let _server = null

let jobStack = {
    cast    : [],
    room    : [],
    client  : [],
    other   : [],
}

    // メッセージ受信後の処理
const next = {
    cast    : () => {return null},
    room    : () => {return null},
    client  : () => {return null},
    other   : () => {return false},
}

/**
 * 証明書を設定
 * @param key string
 * @param cert string
 * @returns SocketServer2Service
 */
function setCerts(key, cert) {
    certs.key  = fs.readFileSync(key)
    certs.cert = fs.readFileSync(cert)
}

/**
 * WebSocketの待受ポート設定
 * @param {number} _port - WebSocketサーバーのポート番号
 * @returns {undefined} このメソッドは値を返しません
 */
function setPort(_port) {
    port = (typeof(_port) === 'number' ) ? _port : port
}

/**
 * メッセージ受信後の処理を設定
 * クライアントから送信された[message]を
 * そのまま受け取り処理する関数を任意で追加出来る
 * ※上書きではなく処理の追加なので注意
 * 
 * @param {Function} _next - メッセージ受信時に実行するコールバック関数
 * @param {string} target - 処理対象のタイプ（'cast', 'room', 'client', 'other'）
 * @returns {undefined} このメソッドは値を返しません
 */
function setNext(
    _next = (data) => {console.log(data)},
    target
) {
    try {
        _next('a')
        next[target] = _next
    } catch (error) {
        
    }
}

/**
 * 接続中の全クライアントに送信
 * @param {any} data - 送信するデータ（文字列、配列、オブジェクト）
 * @returns {undefined} このメソッドは値を返しません
 */
function sendAllClient(data) {
    server.clients.forEach((client) => {
        send(client, 'cast', data)
    })
}


/**
 * その他のリクエストを処理
 * @param {any} data - 処理するデータ
 * @returns {any} next.other関数の実行結果
 */
function otherRequest(data) {
    next.other(data)
}

/**
 * WebSocketサーバーを起動
 * SSL証明書が設定されている場合はHTTPSサーバーを作成し、
 * そうでない場合は通常のWebSocketサーバーを作成する
 * @returns {undefined} このメソッドは値を返しません
 */
function start() {
    if (certs.key !== '' && certs.cert !== '') {
        _server = https.createServer({
            key: certs.key,
            cert: certs.cert,
        })
        server = new ws.Server({ server : _server })
        console.log(`
    [Start SSL Socket Server] Listen Port :: ${port}
        `);
    } else {
        server = new ws.Server({ port : port})
        console.log(`
    [Start Socket Server] Listen Port :: ${port}
        `);
    }

    // サーバーアクション設定
    action()

    if (_server !== null) {
        _server.listen(port)
    }
}

/**
 * WebSocketサーバーの接続とメッセージ受信時の動作を登録
 * クライアント接続時にユニークIDを生成・付与し、
 * メッセージ受信時の処理を設定する
 * @returns {undefined} このメソッドは値を返しません
 */
function action() {
    server.on('connection', (s) => {
        // IDを付与
        s.ipAddress = s._socket.remoteAddress.replace(/^.*:/g,'')
        s.port      = s._socket.remotePort
        s.unique    = buildId()
        s.id        = `${s.ipAddress}:${s.port}:${s.unique}`

        // 生成されたIDを返す
        s.send(JSON.stringify({
            job : 'connection',
            id  : s.id,
        }))

        // 待受開始
        s.on(
            'message',
            async (message) => {
                const m = fromJson(message)
                await lisnHub(m, s)
                executeJob()
            }
        )
    })
}

/**
 * 受信したメッセージのjob毎に処理を振り分け
 * 'cast', 'to_client', 'other', 'get_member'の各jobタイプに応じて
 * 適切な処理を実行し、jobStackにタスクを追加する
 * @param {any} m - 受信したメッセージデータ（JSONパース済み）
 * @param {WebSocket} s - 送信元クライアントのWebSocketオブジェクト
 * @returns {Promise<undefined>} このメソッドは値を返しません
 */
async function lisnHub(m, s) {

    if (m.job === 'cast') {
        const job = (next.cast() !== null)
                        ? next.cast(m) : {to: 'cast', data: m.data}
        addJob(job, 'cast')
    }

    if (m.job === 'to_client' && m.data.client) {
        const job = (next.client() !== null)
                        ? next.client(m)
                        : {to: m.data.client, data: m.data.data}
        addJob(job, 'client')
    }

    if (m.job === 'other') {
        const job = {to: 'other', data: m.data}
        addJob(job, 'other')
    }

    if (m.job === 'get_member') {
        s.send(toJson({
            job     : 'member',
            data    : getClientList()
        }));
    }

}

/**
 * Jobスタックにデータを追加
 * 指定された送信方式に応じてjobStackに処理を追加する
 * @param {Object} job - 実行するジョブ。{to: string, data: any}の形式
 * @param {string} send - 送信方式（'cast': 全配信, 'room': 部屋配信, 'client': 指定配信, 'other': その他）
 * @returns {undefined} このメソッドは値を返しません
 */
function addJob(
    job,
    send
) {
    jobStack[send].push(job);
}

/**
 * スタックされたジョブを実行
 * jobStackに蓄積されたタスクを順次実行し、
 * 実行後にスタックをクリアする
 * @returns {undefined} このメソッドは値を返しません
 */
function executeJob() {

    for (const key in jobStack) {
        if (Object.prototype.hasOwnProperty.call(jobStack, key)) {
            if (jobStack[key].length > 0) {
                jobStack[key].map((job) => {
                    /*console.log(`
                    [send message] JOB: ${key}
                    ${JSON.stringify(job)}
                    `);*/
                    if (key === 'cast') {
                        sendAllClient(job.data);
                    } else if (key === 'other') {
                        otherRequest(fromJson(job.data));
                    }
                })
                jobStack[key] = [];
            }
        }
    }
}

/**
 * 指定されたクライアントにメッセージを送信
 * メッセージをJSON形式でラップしてWebSocket経由で送信する
 * @param {WebSocket} client - 送信先のWebSocketオブジェクト
 * @param {string} job - 送信処理の種別
 * @param {any} data - 送信するデータの中身
 * @returns {undefined} このメソッドは値を返しません
 */
function send(client, job, data) {
    client.send(toJson({
        job     : job,
        data    : data
    }))
}

/**
 * ユニークなクライアントIDを生成
 * Math.randomを使用して16進数のランダムIDを生成する
 * @returns {string} ランダム生成されたクライアントID（16進数4桁）
 */
function buildId() {
    return Math.floor((1 + Math.random()) * 0x10000).toString(16).substring(1);
}

/**
 * 接続中のクライアント一覧を取得
 * 部屋名の指定がある場合は、指定された部屋内のユーザーのみを返す
 * 指定がない場合は、すべての接続中ユーザーを返す
 * @param {string} [room=''] - 部屋名（オプション）
 * @returns {Array<{socketid: string, name: string}>} クライアント情報の配列
 */
function getClientList(
    room = ''
) {
    const clients = [];
    server.clients.forEach((client) => {
        if (room !== '') {
            if (client.room === room) {
                clients.push({
                    socketid    : client.id,
                    name        : (client.name === undefined) ? 'user' : client.name,
                });
            }
        } else {
            clients.push({
                socketid    : client.id,
                name        : (client.name === undefined) ? 'user' : client.name,
            });
        }
    })
    console.log('clients:: ' + clients);
    return clients;
}

/**
 * オブジェクトをJSON文字列に変換
 * @param {any} data - JSON文字列に変換するデータ
 * @returns {string} JSON文字列
 */
function toJson(data) {
    return JSON.stringify(data);
}

/**
 * JSON文字列をオブジェクトに変換
 * @param {string} data - パースするJSON文字列
 * @returns {any} パースされたオブジェクト
 */
function fromJson(data) {
    return JSON.parse(data);
}

module.exports = {
    setCerts,
    setPort,
    setNext,
    sendAllClient,
    start,
    action,
    lisnHub,
    addJob,
    executeJob,
    send,
    buildId,
    getClientList,
    toJson,
    fromJson
};