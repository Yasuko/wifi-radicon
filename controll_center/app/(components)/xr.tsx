'use client'
import React, { useEffect } from "react"

import {
    XR as XRService,
} from "@/src/domain/Cam/helper/xr.helper"

export default function XR() {
    useEffect(() => {
        const mode = XRService()
        if (mode === 1) {
            // VRモードの場合、panorama_viewを非表示にする
            const panoramaView = document.getElementById("panorama_view")
            if (panoramaView) {
                panoramaView.style.display = "none"
            }
        } else {
            // パノラマモードの場合、xr_view1とxr_view2を非表示にする
            const xrView1 = document.getElementById("xr_view1")
            const xrView2 = document.getElementById("xr_view2")
            if (xrView1) {
                xrView1.style.display = "none"
            }
            if (xrView2) {
                xrView2.style.display = "none"
            }
        }


        setTimeout(() => {
            window.scrollTo(0, 1)
        }, 1000)
    }, [])

    return (
        <>
        <div
            className="
                absolute top-0 left-0
                flex items-center justify-center
                w-full h-full
                m-0 p-0
            "
            id="xr_view_container">
            <div
                id="xr_view1"
                className="relative top-[-50px] w-1/2 h-3/4 m-0 mx-auto p-0">
            </div>
            <div
                id="xr_view2"
                className="relative top-[-50px] w-1/2 h-3/4 m-0 mx-auto p-0">
            </div>
            <div
                id="panorama_view"
                className="absolute top-[50px] w-full h-[90%] m-0 mx-auto p-0 rounded-lg">
            </div>
        </div>
        <video
            id="video"
            className="hidden"
            autoPlay
            muted
            playsInline></video>
        </>
    )
}
