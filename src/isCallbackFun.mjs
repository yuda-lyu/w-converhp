import isfun from 'wsemi/src/isfun.mjs'
import chkReadable from 'wsemi/src/chkReadable.mjs'


/**
 * 判定使用端交來之值是否可作為回呼(verifyConn、getToken、cbProgress; 帳本 R36)
 *
 * 可用 = 可讀(wsemi chkReadable)之函數(typeof 為 function)且非 async generator 函數(async function*)
 *
 * why 不只用 wsemi 之 isfun: 其自 1.9.96 起以 typeof 判定, 下列兩類由 false 變 true, 而本套件之回呼需要「呼叫後得到結果」:
 *   - async generator 函數: 呼叫只回傳 AsyncGenerator 物件、函式本體不執行 —— verifyConn 永遠得不到 true(靜默全拒), getToken 把該物件當 token 送出, cbProgress 不執行
 *   - 不可讀之值(已撤銷之函數 Proxy、讀 Symbol.toStringTag 即拋之函數、get 陷阱拋錯之函數 Proxy): 依本套件既有口徑視為非函數(帳本 R32; dspec〈輸入參數之檢測機制〉V11)——
 *     已撤銷者呼叫即拋 TypeError; 讀標籤即拋者若放行, verifyConn 由全拒變為放行
 * 只壞 has 陷阱之函數 Proxy 為可讀(帳本 R32), 偽造標籤之函數(typeof 為 function)為函數(dspec F1)
 * sync generator 函數(function*)不在本次排除(其處置未隨 wsemi 變更)
 *
 * 不呼叫受檢之值、永不拋錯
 *
 * @param {*} v 輸入任意值
 * @returns {Boolean} 回傳是否可作為回呼
 */
function isCallbackFun(v) {

    //不可讀者(讀型別標籤即拋)
    if (chkReadable(v) !== '') {
        return false
    }

    //typeof
    if (!isfun(v)) {
        return false
    }

    //async generator 函數, 讀標籤之第二次讀取亦可能拋錯(getter 每次行為可不同), 一律視為不可用
    try {
        return Object.prototype.toString.call(v) !== '[object AsyncGeneratorFunction]'
    }
    catch (err) {
        return false
    }
}


export default isCallbackFun
