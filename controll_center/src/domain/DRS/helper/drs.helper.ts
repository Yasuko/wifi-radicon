// Audio関連の変数
/**
 * 現在のオーディオコンテキスト。未初期化または停止時は null。
 */
let audioContext: AudioContext | null = null;

/**
 * オーディオ解析用のアナライザーノード。未初期化時は null。
 */
let analyser: AnalyserNode | null = null;

/**
 * 取得中のメディアストリーム（マイク入力）。未接続時は null。
 */
let mediaStream: MediaStream | null = null;

/**
 * 音量検知のしきい値（RMS）。この値を超えたときにコールバックを起動。
 */
let volumeThreshold: number = 0.1;

/**
 * 音量がしきい値を超えた際に呼び出されるコールバック。未登録時は null。
 */
let registeredCallback: (() => void) | null = null;

/**
 * 描画用の2Dキャンバスコンテキスト。未取得時は null。
 */
let ctx: CanvasRenderingContext2D | null = null;

/**
 * 音量検知ループ用の requestAnimationFrame ハンドル。未実行時は null。
 */
let audioTelemetry: number | null = null;

/**
 * サイン波描画ループ用の requestAnimationFrame ハンドル。未実行時は null。
 */
let sinWave: number | null = null;

/**
 * 現在の音量しきい値を取得します。
 * @returns 現在設定されているRMSのしきい値
 */
export const getVolumeThreshold = (): number => {
	return volumeThreshold;
};

/**
 * 音量しきい値を設定します。
 * @param threshold 設定するRMSのしきい値
 */
export const setVolumeThreshold = (threshold: number): void => {
	volumeThreshold = threshold;
};

/**
 * 音量がしきい値を超過した際に呼ばれるコールバックを登録します。
 * @param callback 呼び出されるコールバック関数
 */
export const registerCallback = (callback: () => void): void => {
	registeredCallback = callback;
};

/**
 * ユーザーのマイクへアクセスし、MediaStream を取得します。
 * @returns 取得した MediaStream
 * @throws ユーザー拒否やデバイス未検出等で取得に失敗した場合に例外を送出
 */
export const connectMediaDevice = async (): Promise<MediaStream> => {
	try {
		mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
		return mediaStream;
	} catch (err) {
		console.error("Failed to connect MediaDevice", err);
		throw err;
	}
};

/**
 * MediaStream の取得と AudioContext/AnalyserNode の初期化を行います。
 * @returns なし
 */
export const initializeMediaDevice = async (): Promise<void> => {
	mediaStream = await connectMediaDevice();
	audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
	const source = audioContext.createMediaStreamSource(mediaStream);
	analyser = audioContext.createAnalyser();
	analyser.fftSize = 2048;
	source.connect(analyser);
};

/**
 * 音量検知ループを開始し、指定のキャンバスにサイン波の描画を開始します。
 * 初期化が未実施の場合は処理を中断します。
 * @param canvasElement サイン波を描画する HTMLCanvasElement
 */
export const startListening = (canvasElement: HTMLCanvasElement): void => {
	if (!audioContext || !analyser) {
		console.error("AudioContext or Analyser is not initialized");
		return;
	}
	detectVolumeLoop();
	displaySinWave(canvasElement);
};

/**
 * リスニングと描画を停止し、関連リソースを解放します。
 * @param canvas クリア対象の HTMLCanvasElement
 */
export const stopListening = (canvas: HTMLCanvasElement): void => {
	if (mediaStream) {
		mediaStream.getTracks().forEach(track => track.stop());
	}

	if (audioContext) {
		audioContext.close().catch(err => {
			console.error("Failed to close AudioContext", err);
		});
	}

	if (audioTelemetry !== null) cancelAnimationFrame(audioTelemetry);
	if (sinWave !== null) cancelAnimationFrame(sinWave);

	ctx = canvas.getContext("2d");
	if (ctx !== null) {
		ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
	}

	audioContext = null;
	analyser = null;
	mediaStream = null;
	registeredCallback = null;
};

/**
 * 内部用: 音量（RMS）を継続的に計算し、しきい値超過時にコールバックを呼び出します。
 * @returns なし
 */
const detectVolumeLoop = (): void => {
	const dataArray = new Uint8Array(analyser!.frequencyBinCount);
	const loop = () => {
		analyser!.getByteTimeDomainData(dataArray);
		const rms = Math.sqrt(
			dataArray.reduce((sum, value) => {
				const norm = (value - 128) / 128;
				return sum + norm * norm;
			}, 0) / dataArray.length
		);
		if (rms > getVolumeThreshold() && registeredCallback) {
			registeredCallback();
		}
		audioTelemetry = requestAnimationFrame(loop);
	};
	loop();
};

/**
 * 指定されたキャンバスに流れるサイン波アニメーションを描画します。
 * @param canvas 描画対象の HTMLCanvasElement
 */
export const displaySinWave = (canvas: HTMLCanvasElement): void => {
	ctx = canvas.getContext("2d");
	if (!ctx) {
		console.error("Failed to get 2D canvas context");
		return;
	}
	const width = canvas.width;
	const height = canvas.height;
	let offset = 0;
	const draw = () => {
		ctx!.clearRect(0, 0, width, height);
		ctx!.beginPath();
		for (let x = 0; x < width; x++) {
			const y = height / 2 + Math.sin((x + offset) * 0.05) * (height / 4);
			x === 0 ? ctx!.moveTo(x, y) : ctx!.lineTo(x, y);
		}
		ctx!.stroke();
		offset += 2;
		sinWave = requestAnimationFrame(draw);
	};
	draw();
};

/**
 * MediaStream の接続状態を確認し、切断されている場合は再初期化します。
 * @returns なし
 */
export const checkAndReconnectMediaDevice = async (): Promise<void> => {
	if (!mediaStream || !mediaStream.active) {
		console.warn("MediaStream is disconnected. Reconnecting...");
		await initializeMediaDevice();
	}
};
