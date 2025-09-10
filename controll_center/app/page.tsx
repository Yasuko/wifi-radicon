'use client'
import React, { useEffect } from "react"
import Controler from "@/app/(components)/controler"
import XR from "@/app/(components)/xr"
import DRS from "./(components)/drs"

export default function Home() {

    return (
        <div
        className="
            grid grid-cols-3
            w-svw h-svh
            items-center justify-items-center
            p-0 pb-10 m-0
            font-[family-name:var(--font-geist-sans)]
        ">
            <XR />

            <div
                className="
                    col-span-3
                    absolute top-[1%] right-[20%]
                    grid grid-cols-3 gap-4
                    ">
                <div>x: <p id="x_1"></p></div>
                <div>y: <p id="y_1"></p></div>
                <div>z: <p id="z_1"></p></div>

                <div>x2: <p id="gx_2"></p></div>
                <div>y2: <p id="gy_2"></p></div>
                <div>z2: <p id="gz_2"></p></div>

            </div>


            <Controler />
            <DRS />
        </div>
    )
}
