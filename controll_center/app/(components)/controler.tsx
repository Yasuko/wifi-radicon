'use client'
import React, { useMemo, useState } from "react"
import { useAppDispatch } from "@/src/_store/configureStore"

/**
 * 画面上部に表示する操作パレット。
 * Control/Cam/Position/FullScreen の 4 項目をトリガーします。
 */
export default function Controller() {
    const dispatch = useAppDispatch()
    const [selected, setSelected] = useState<number>(0)

    /** ナビゲーション項目の型 */
    type NavItem = { key: string; label: string; icon: React.ReactNode; onPress: () => void }

    // ナビゲーション項目: ラベル・アイコン・アクション
    const items = useMemo<NavItem[]>(
        () => [
            {
                key: 'control',
                label: 'Control',
                icon: '🎮',
                onPress: () => dispatch({ type: 'ControlAction/callControl' }),
            },
            {
                key: 'movie',
                label: 'Movie',
                icon: '🎥',
                onPress: () => dispatch({ type: 'CamAction/initialize' }),
            },
            {
                key: 'position',
                label: 'Position',
                icon: '📍',
                onPress: () => dispatch({ type: 'CamAction/position' }),
            },
            {
                key: 'fullscreen',
                label: 'Full screen',
                icon: '⛶',
                onPress: () => makeFullScreen('xr_view_container'),
            },
        ],
        [dispatch]
    )

    return (
        <nav
            aria-label="Primary"
            className="fixed top-0 inset-x-0 z-50 flex justify-center pointer-events-none"
        >
            <div className="pointer-events-auto mx-4 mt-3 w-full max-w-[720px]">
                <div
                    className="rounded-3xl bg-white/90 dark:bg-neutral-900/80 backdrop-blur shadow-lg ring-1 ring-black/5"
                >
                    <ul className="grid grid-cols-4 gap-1 px-2 py-1">
                        {items.map((item, idx) => {
                            const isActive = selected === idx
                            return (
                                <li key={item.key} className="">
                                    <button
                                        type="button"
                                        aria-current={isActive ? 'page' : undefined}
                                        aria-pressed={isActive}
                                        onClick={() => {
                                            setSelected(idx)
                                            item.onPress()
                                        }}
                                        className={[
                                            'group relative w-full select-none',
                                            'flex flex-col items-center justify-center gap-1',
                                            'rounded-2xl px-3 py-2 transition-colors',
                                            'outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/70',
                                            'active:bg-neutral-900/5 dark:active:bg-white/10',
                                            isActive
                                                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-200'
                                                : 'text-neutral-700 dark:text-neutral-200 hover:bg-neutral-900/5 dark:hover:bg-white/5',
                                        ].join(' ')}
                                    >
                                        <span
                                            className={[
                                                'flex h-6 w-6 items-center justify-center text-base leading-none',
                                                isActive ? 'opacity-100' : 'opacity-80',
                                            ].join(' ')}
                                            aria-hidden
                                        >
                                            {item.icon}
                                        </span>
                                        <span
                                            className={[
                                                'text-[11px] font-medium tracking-wide',
                                                isActive
                                                    ? 'text-indigo-700 dark:text-indigo-200'
                                                    : 'text-neutral-600 dark:text-neutral-300',
                                            ].join(' ')}
                                        >
                                            {item.label}
                                        </span>
                                    </button>
                                </li>
                            )
                        })}
                    </ul>
                </div>
            </div>
        </nav>
    )
}

/** フルスクリーン切り替え（対象IDを指定） */
const makeFullScreen = (elementId: string) => {
    const target = document.getElementById(elementId) as HTMLElement | null
    if (!target) return
    if (target.requestFullscreen) {
        target.requestFullscreen()
    }
}