'use client'

import {
    Scene, PerspectiveCamera, WebGLRenderer,
    Mesh, MeshBasicMaterial,
    SphereGeometry,
    Texture, MathUtils
} from "three" 

import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { KalmanFilter } from './_helper/filter.helper'

const Spec = {
    Screen: {
        width: 990,
        height: 510,
    },
    Camera: {
        fov: 72,
        near: 0.1,
        far: 1000,
        x: 0,
        y: 1.6,
        z: 1.2,
    },
    Sphere: {
        radius: 400,
        widthSegments: 60,
        heightSegments: 40,
    },
    Controls: {
        enableZoom: false,
        enablePan: false,
        enableRotate: true,
        rotateSpeed: -0.2,
    },
    Renderer: {
        clearColor: 0x000000,
        videoTarget: 'remote-video',
        videoMode: 0, // 0: 通常、1: VR
        xrViewTarget1: 'xr_view1',
        xrViewTarget2: 'xr_view2',
        panoramaViewTarget: 'panorama_view'
    }
}

type SpecType = typeof Spec

/**
 * 画面サイズの設定更新
 * @param spec Partial<SpecType["Screen"]>
 * @returns
 * 
 * @argument width: number  // スクリーンの幅
 * @argument height: number // スクリーンの高さ
 */
export const setScreenSize = (spec: Partial<SpecType["Screen"]>) => Object.assign(Spec.Screen, spec)

/**
 * カメラの設定更新
 * @param spec Partial<SpecType["Camera"]>
 * @returns
 * 
 * @argument fov: number  // 視野角
 * @argument near: number // カメラの最近距離
 * @argument far: number  // カメラの最遠距離
 * @argument x: number    // カメラのx座標
 * @argument y: number    // カメラのy座標
 * @argument z: number    // カメラのz座標
 */
export const setCameraSpec = (spec: Partial<SpecType["Camera"]>) => Object.assign(Spec.Camera, spec)

/**
 * カメラポジションの設定更新
 * @param spec Partial<SpecType["Sphere"]>
 * @returns
 * 
 * @argument radius: number        // 球体の半径
 * @argument widthSegments: number // 球体の横分割数
 * @argument heightSegments: number // 球体の縦分割数
 */
export const setCameraPosition = (spec: Partial<SpecType["Camera"]>) => Object.assign(Spec.Camera, spec)

/**
 * 投影球体の設定更新
 * @param spec Partial<SpecType["Sphere"]>
 * @returns
 * 
 * @argument radius: number        // 球体の半径
 * @argument widthSegments: number // 球体の横分割数
 * @argument heightSegments: number // 球体の縦分割数
 */
export const setSphereSpec = (spec: Partial<SpecType["Sphere"]>) => Object.assign(Spec.Sphere, spec)

/**
 * コントロールの設定更新
 * @param spec Partial<SpecType["Controls"]>
 * @returns
 * 
 * @argument enableZoom: boolean   // ズームを有効にするか
 * @argument enablePan: boolean    // パンを有効にするか
 * @argument enableRotate: boolean // 回転を有効にするか
 * @argument rotateSpeed: number   // 回転速度
 */
export const setControlsSpec = (spec: Partial<SpecType["Controls"]>) => Object.assign(Spec.Controls, spec)

/**
 * レンダラーの設定更新
 * @param spec Partial<SpecType["Renderer"]>
 * @returns
 * 
 * @argument clearColor: number    // 背景色
 * @argument videoTarget: string   // ビデオターゲットのID
 * @argument xrViewTarget: string  // XRビューターゲットのID
 */
export const setRendererSpec = (spec: Partial<SpecType["Renderer"]>) => Object.assign(Spec.Renderer, spec)



/**
 * カメラの画角を変更します。
 * @param lookAtX : number  // X軸の注視点
 * @param lookAtY : number  // Y軸の注視点
 * @param lookAtZ : number  // Z軸の注視点
 * @param filter : boolean  // フィルタリングを適用するか
 * @returns
 */
export const setCameraAngle = (
    lookAtX: number,
    lookAtY: number,
    lookAtZ: number,
    filter: boolean = true
): void => {
    if (!camera) return
    const filteredX = (filter) ? kfX.filter(lookAtX) : lookAtX;
    const filteredY = (filter) ? kfY.filter(lookAtY) : lookAtY;
    const filteredZ = (filter) ? kfZ.filter(lookAtZ) : lookAtZ;

    // 加速度を積分して速度を計算
    velocity.x += filteredX * 0.01; // 0.01はサンプリング間隔の例
    velocity.y += filteredY * 0.01;
    velocity.z += filteredZ * 0.01;

    // 速度を減衰させる
    velocity.x *= dampingFactor;
    velocity.y *= dampingFactor;
    velocity.z *= dampingFactor;
    

    // 速度を積分して位置を計算し、カメラの回転を更新
    cameraRotation.x += MathUtils.degToRad(velocity.x);
    cameraRotation.y -= MathUtils.degToRad(velocity.y);
    cameraRotation.z += MathUtils.degToRad(velocity.z);

    camera.rotation.x = cameraRotation.x;
    camera.rotation.y = cameraRotation.y;
    camera.rotation.z = cameraRotation.z;
}



let scene: Scene | null = null
let camera: PerspectiveCamera | null = null
let renderer1: WebGLRenderer | null = null
let renderer2: WebGLRenderer | null = null
let renderer3: WebGLRenderer | null = null
let videoTexture: Texture | null = null

let videoMode: number = 0
let videoTarget: HTMLVideoElement | null = null
let xrViewTarget1: HTMLElement | null = null
let xrViewTarget2: HTMLElement | null = null
let panoramaViewTarget: HTMLElement | null = null

let animateId: number | null = null

const kfX = new KalmanFilter({ R: 0.01, Q: 4 });
const kfY = new KalmanFilter({ R: 0.01, Q: 4 });
const kfZ = new KalmanFilter({ R: 0.01, Q: 4 });

// カメラの回転を保持する変数
let cameraRotation = { x: 0, y: 0, z: 0 };
let velocity = { x: 0, y: 0, z: 0 };

// 減衰係数
const dampingFactor = 0.6;
const decay = 0.8;

/**
 * 初期化関数
 */
export const init = () => {
    // シーン、カメラ、レンダラーのセットアップ
    scene = new Scene()
    camera = new PerspectiveCamera(
                Spec.Camera.fov,
                Spec.Screen.width / Spec.Screen.height,
                Spec.Camera.near,
                Spec.Camera.far
            )

    // カメラの位置設定
    camera.position.set(Spec.Camera.x, Spec.Camera.y, Spec.Camera.z)
    scene.add(camera)
    camera.lookAt(scene.position);

    // ビデオモード設定
    videoMode = Spec.Renderer.videoMode

    // ビデオテクスチャの作成
    videoTarget = document.getElementById(Spec.Renderer.videoTarget) as HTMLVideoElement
    videoTarget.play()

    // キャンバスの作成
    const canvas = document.createElement('canvas');
    canvas.width = Spec.Screen.width;
    canvas.height = Spec.Screen.height;
    const context = canvas.getContext('2d');

    // アニメーションループでビデオをキャンバスに描画
    const drawVideoToCanvas = () => {
        if (context && videoTarget) {
            context.fillStyle = 'gray';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(videoTarget, 1000, 200, Spec.Screen.width / 1.5, Spec.Screen.height / 1.5);
        }
        requestAnimationFrame(drawVideoToCanvas);
    }
    drawVideoToCanvas();

    videoTexture = new Texture(canvas);
    videoTexture.needsUpdate = true

    // 球体ジオメトリとマテリアルの作成
    const geometry = new SphereGeometry(Spec.Sphere.radius, Spec.Sphere.widthSegments, Spec.Sphere.heightSegments)
    geometry.scale(-1, 1, 1); // 内側に描画するためにスケールを反転
    const material = new MeshBasicMaterial({ map: videoTexture })

    // メッシュの作成とシーンへの追加
    const sphere = new Mesh(geometry, material)
    scene.add(sphere)

    if (videoMode === 1) {

        renderer1 = new WebGLRenderer({antialias: true})
        renderer1.setPixelRatio(window.devicePixelRatio)
        renderer1.setSize(Spec.Screen.width * 0.48, Spec.Screen.height * 0.8)

        renderer2 = new WebGLRenderer({antialias: true})
        renderer2.setPixelRatio(window.devicePixelRatio)
        renderer2.setSize(Spec.Screen.width * 0.48, Spec.Screen.height * 0.8)


        xrViewTarget1 = document.getElementById(Spec.Renderer.xrViewTarget1) as HTMLElement
        xrViewTarget2 = document.getElementById(Spec.Renderer.xrViewTarget2) as HTMLElement
        xrViewTarget1.appendChild(renderer1.domElement)
        xrViewTarget2.appendChild(renderer2.domElement)
    } else {
        console.log("Panorama mode")
        renderer1 = new WebGLRenderer({antialias: true})
        renderer1.setPixelRatio(window.devicePixelRatio)
        renderer1.setSize(Spec.Screen.width, Spec.Screen.height)

        panoramaViewTarget = document.getElementById(Spec.Renderer.panoramaViewTarget) as HTMLElement
        panoramaViewTarget.appendChild(renderer1.domElement)
    }

    // OrbitControlsの設定
    const controls = new OrbitControls(camera, renderer1.domElement)
    controls.enableZoom = Spec.Controls.enableZoom
    controls.enablePan = Spec.Controls.enablePan
    controls.enableRotate = Spec.Controls.enableRotate
    controls.rotateSpeed = Spec.Controls.rotateSpeed
    controls.maxPolarAngle = Math.PI * 0.6
    controls.minPolarAngle = Math.PI * 0.4

    // アニメーションループ
    const animate = () => {
        if (!scene || !camera || !renderer1 || !videoTexture) return
        animateId = requestAnimationFrame(animate)
        videoTexture.needsUpdate = true;

        if (videoMode === 1) {
            renderer1.render(scene, camera)
            renderer2.render(scene, camera)
        } else {
            renderer1.render(scene, camera)
        }
    }

    animate()
}

/**
 * アニメーションを停止します。
 */
export const stopAnimation = () => {
    scene = null
    camera = null
    renderer1 = null
    renderer2 = null
    renderer3 = null
    videoTexture = null
    videoMode = 0
    videoTarget = null
    xrViewTarget1 = null
    xrViewTarget2 = null
    panoramaViewTarget = null
    cancelAnimationFrame(animateId!)
}



