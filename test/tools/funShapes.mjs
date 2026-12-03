/**
 * 回呼型選項之函數形狀軸(帳本 R36): wsemi 1.9.96 起 isfun 以 typeof 判定, 下列形狀由 false 變 true, 本套件各站點之處置須逐格鎖住
 * 供 test/unit-isCallbackFun.test.mjs 與 test/api-callbackOptions.test.mjs 共用(帳本 R25: 非測試之共用 mjs 置於 test/tools)
 *
 * 每個形狀之 make(ret) 回傳 { v, n }: v 為交給本套件之值, n() 為 v 被呼叫之次數(已撤銷之 Proxy 與未包 Proxy 之 async generator 無從計數者恆為 0)
 * ret 為「被呼叫時回傳之值」(verifyConn 用 true、getToken 用 'tk'、cbProgress 不用)
 */

//counted, 以 Proxy 之 apply 陷阱計數(不改變目標之型別標籤, 故 async generator 仍讀得 [object AsyncGeneratorFunction])
let counted = (target, traps = {}) => {
    let n = 0
    let v = new Proxy(target, {
        ...traps,
        apply(t, th, args) {
            n += 1
            return Reflect.apply(t, th, args)
        },
    })
    return { v, n: () => n }
}

let revoked = (target) => {
    let r = Proxy.revocable(target, {})
    r.revoke()
    return { v: r.proxy, n: () => 0 }
}

//tagThrows, 讀 Symbol.toStringTag 即拋之函數
let tagThrows = (ret) => {
    let n = 0
    let f = function() {
        n += 1
        return ret
    }
    Object.defineProperty(f, Symbol.toStringTag, {
        get() {
            throw new Error('toStringTag boom')
        },
    })
    return { v: f, n: () => n }
}

//usable, 本套件視為可用之回呼(可讀之函數, 非 async generator)
let usable = {
    '一般函數': (ret) => counted(function() {
        return ret
    }),
    'async 函數': (ret) => counted(async function() {
        return ret
    }),
    '只壞 has 陷阱之函數 Proxy(帳本 R32: has 不讀, 視為可讀)': (ret) => counted(function() {
        return ret
    }, {
        has() {
            throw new Error('has boom')
        },
    }),
    '偽標籤 [object Object] 之函數(typeof 為 function)': (ret) => counted(Object.defineProperty(function() {
        return ret
    }, Symbol.toStringTag, { value: 'Object' })),
}

//unusable, 本套件視為非函數(取預設、視為未給或拒絕)之函數型值
let unusable = {
    'async generator 函數': () => ({ v: async function * () {}, n: () => 0 }),
    'async generator 函數(以計數之 Proxy 包覆)': () => counted(async function * () {}),
    'bound async generator 函數': () => {
        let g = async function * () {}
        return counted(g.bind(null))
    },
    '已撤銷之函數 Proxy': () => revoked(function() {}),
    '已撤銷之 async generator 函數 Proxy': () => revoked(async function * () {}),
    '讀 Symbol.toStringTag 即拋之函數': tagThrows,
    'get 陷阱拋錯之函數 Proxy': (ret) => counted(function() {
        return ret
    }, {
        get() {
            throw new Error('get boom')
        },
    }),
}

let r = {
    usable,
    unusable,
    counted,
}

export default r
