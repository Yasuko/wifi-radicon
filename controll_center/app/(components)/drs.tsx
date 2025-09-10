'use client'
import React from "react"
import { useAppDispatch } from "@/src/_store/configureStore"

export default function DRS() {
    const dispatch = useAppDispatch()

    return (
        <div
        className="
            fixed bottom-0 left-[2%]
            flex items-center
            w-full h-[60px]
            gap-2
        ">
            <button
                type="button"
                aria-label="DRS"
                onClick={() => dispatch({ type: 'DRSAction/test' })}
                className={[
                    // layout
                    'group relative inline-flex items-center justify-center select-none',
                    'w-[200px] px-4 py-3 rounded-2xl',
                    // dark-theme semi-transparent surface (Material-like)
                    'bg-neutral-900/40 text-neutral-100 backdrop-blur-sm',
                    'ring-1 ring-white/10 shadow-md',
                    // interactions
                    'transition-all duration-200',
                    'hover:bg-neutral-900/50 hover:shadow-lg',
                    'active:bg-neutral-900/60 active:shadow-sm',
                    // focus visibility
                    'outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70',
                    // explicit dark adjustments (for systems with dark class)
                    'dark:bg-neutral-800/40 dark:hover:bg-neutral-800/55 dark:active:bg-neutral-800/70'
                ].join(' ')}
            >
                {/* pressed overlay to mimic MD ripple feel (simple) */}
                <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-2xl bg-white/15 opacity-0 transition-opacity duration-100 group-active:opacity-100"
                />
                {/* icon + label */}
                <span aria-hidden className="mr-2 flex h-5 w-5 items-center justify-center leading-none opacity-90">🎛️</span>
                <span className="text-sm font-medium tracking-wide">DRS</span>
            </button>
            <canvas
                id="drs-audio-canvas"
                width={320}
                height={240}/>
        </div>
    )
}

