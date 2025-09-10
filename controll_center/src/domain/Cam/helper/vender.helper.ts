// 現在の環境が iPhone かどうかを判定
// - 引数なし
// - boolean のみを返す（SSR 環境では false）
export const isIPhone = (): boolean => {
    if (typeof navigator === 'undefined') return false
    const ua = navigator.userAgent || ''
    // 明示的に Android を除外し、iPad を誤検知しないように iPhone のみ判定
    if (/Android/i.test(ua)) return false
    return /\biPhone\b/i.test(ua)
}

// 現在の環境が Android かどうかを判定
// - 引数なし
// - boolean のみを返す（SSR 環境では false）
export const isAndroid = (): boolean => {
    if (typeof navigator === 'undefined') return false
    const ua = navigator.userAgent || ''
    return /Android/i.test(ua)
}
