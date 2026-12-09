const path = require('path'); // 引入 Node.js 內建路徑處理模組
const http = require('http'); // 引入 Node.js 內建 HTTP 伺服器模組
const express = require('express'); // 引入 Express 網頁框架模組
const { Server } = require('socket.io'); // 引入 Socket.IO 即時雙向通訊伺服器類別

const PORT = Number(process.env.PORT) || 3000; // 從環境變數讀取埠號，若未設定則預設使用 3000
const TEACHER_KEY = process.env.TEACHER_KEY || ''; // 從環境變數讀取老師重置局數用的密碼
const RAW_ALLOW_ORIGIN = process.env.ALLOW_ORIGIN || ''; // 從環境變數讀取允許跨網域連線的 GitHub Pages 網址
const ALLOW_ORIGINS = RAW_ALLOW_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean); // 將多個允許來源以逗號拆分為陣列並去除空白
const CORS_ORIGIN = ALLOW_ORIGINS.length > 0 ? ALLOW_ORIGINS : '*'; // 若有設定 ALLOW_ORIGIN 則套用白名單，否則預設允許全部來源

const MAX_QUESTIONS = 6; // 定義本局遊戲總題數為 6 題
const MIN_X = -20; // 定義地圖可移動範圍的 X 軸最小值
const MAX_X = 40; // 定義地圖可移動範圍的 X 軸最大值
const MIN_Z = -20; // 定義地圖可移動範圍的 Z 軸最小值
const MAX_Z = 20; // 定義地圖可移動範圍的 Z 軸最大值
const MAX_CHAR_ID = 20; // 定義角色編號的最大允許值

const app = express(); // 建立 Express 應用程式實例
const server = http.createServer(app); // 使用 Express 建立 HTTP 伺服器
const io = new Server(server, { // 建立 Socket.IO 伺服器並設定跨網域規則
  cors: { // 設定 CORS 跨網域允許選項
    origin: CORS_ORIGIN, // 套用環境變數 ALLOW_ORIGIN 設定的允許網域
    methods: ['GET', 'POST'] // 允許的 HTTP 請求方法
  } // 結束 cors 設定物件
}); // 結束 Socket.IO 伺服器建立

app.use((req, res, next) => { // 設定 Express 跨網域回應標頭中介軟體
  const reqOrigin = req.headers.origin; // 取得請求來源網域
  if (CORS_ORIGIN === '*') { // 若未限制特定來源網域
    res.setHeader('Access-Control-Allow-Origin', '*'); // 允許所有來源存取
  } else if (reqOrigin && ALLOW_ORIGINS.includes(reqOrigin)) { // 若請求來源在白名單內
    res.setHeader('Access-Control-Allow-Origin', reqOrigin); // 回傳該合法來源允許跨網域
  } // 結束來源網域檢查
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); // 設定允許的跨網域 HTTP 方法
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); // 設定允許的請求標頭
  next(); // 繼續執行下一個中介軟體
}); // 結束跨網域中介軟體

app.use(express.static(path.join(__dirname, 'public'))); // 提供 public 資料夾內的靜態網頁檔案

const players = new Map(); // 使用記憶體 Map 儲存所有連線中的玩家狀態（不使用資料庫）
let finishCounter = 0; // 記錄本局六題全對的完成順序流水號
let roundStartTime = Date.now(); // 記錄本局開始的伺服器時間戳記

function sanitizeNickname(rawName) { // 定義檢查並清理玩家暱稱的函式
  if (typeof rawName !== 'string') return '冒險者'; // 若型別不是字串則回傳預設暱稱
  const cleaned = rawName.trim().replace(/[\r\n\t]/g, ''); // 去除前後空白與換行符號
  const chars = Array.from(cleaned).slice(0, 12); // 以字元陣列截斷，確保最多 12 個字
  return chars.length > 0 ? chars.join('') : '冒險者'; // 若清理後為空則回傳預設暱稱
} // 結束 sanitizeNickname 函式

function toFiniteNumber(val, fallback) { // 定義檢查數值是否為有限數字的函式
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback; // 僅接受合法有限數字，否則回傳預設值
} // 結束 toFiniteNumber 函式

function clampNumber(val, min, max) { // 定義將數值限制在安全範圍內的函式
  return Math.min(max, Math.max(min, val)); // 夾取於最小值與最大值之間
} // 結束 clampNumber 函式

function toIntInRange(val, min, max, fallback) { // 定義檢查整數並限制範圍的函式
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback; // 非有限數字則回傳預設值
  return clampNumber(Math.trunc(val), min, max); // 截斷為整數並限制於允許範圍內
} // 結束 toIntInRange 函式

function buildRankList() { // 定義整理記憶體排行榜資料的函式
  const list = Array.from(players.values()).map((p) => ({ // 將玩家 Map 轉換為排行榜顯示陣列
    id: p.id, // 玩家連線識別碼
    nickname: p.nickname, // 玩家暱稱（最多 12 字）
    characterId: p.characterId, // 玩家角色編號
    correctCount: p.correctCount, // 目前答對題數
    firstTryCount: p.firstTryCount, // 第一次就答對題數
    finishOrder: p.finishOrder, // 六題全對的完成順序（未完成為 null）
    durationMs: p.durationMs // 六題全對的伺服器計算用時（毫秒，未完成為 null）
  })); // 結束玩家物件映射

  list.sort((a, b) => { // 依照完成順序、答對題數與第一次答對數排序排行榜
    const aDone = a.finishOrder !== null; // 判斷玩家 A 是否已六題全對
    const bDone = b.finishOrder !== null; // 判斷玩家 B 是否已六題全對
    if (aDone && bDone) return a.finishOrder - b.finishOrder; // 皆完成時依伺服器記錄的完成順序由小到大排列
    if (aDone !== bDone) return aDone ? -1 : 1; // 已完成的玩家排在未完成玩家之前
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount; // 未完成者先比總答對題數由高到低
    if (b.firstTryCount !== a.firstTryCount) return b.firstTryCount - a.firstTryCount; // 再比第一次就答對題數由高到低
    return a.nickname.localeCompare(b.nickname, 'zh-Hant'); // 最後依暱稱筆畫穩定排序
  }); // 結束排序比較函式

  return list; // 回傳排序完成的新排行榜陣列
} // 結束 buildRankList 函式

function broadcastRank() { // 定義廣播最新排行榜給所有連線玩家的函式
  io.emit('rank', buildRankList()); // 透過 rank 事件將最新排行榜送給大家
} // 結束 broadcastRank 函式

io.on('connection', (socket) => { // 監聽新玩家建立 Socket.IO 連線事件
  socket.on('join', (payload) => { // 監聽玩家送出 join（暱稱、角色編號）加入遊戲
    const data = payload && typeof payload === 'object' ? payload : {}; // 確保傳入資料為物件格式
    const nickname = sanitizeNickname(data.nickname); // 檢查並限制暱稱最多 12 個字
    const characterId = toIntInRange(data.characterId, 0, MAX_CHAR_ID, 0); // 檢查角色編號必須在 0 到 MAX_CHAR_ID 之間
    const startX = clampNumber(toFiniteNumber(data.x, -8.5), MIN_X, MAX_X); // 檢查初始 X 座標並限制於地圖範圍
    const startZ = clampNumber(toFiniteNumber(data.z, -8.5), MIN_Z, MAX_Z); // 檢查初始 Z 座標並限制於地圖範圍
    const startFacing = clampNumber(toFiniteNumber(data.facing, 0), -Math.PI * 2, Math.PI * 2); // 檢查初始面向角度範圍

    players.set(socket.id, { // 在記憶體中建立該玩家的完整資料紀錄
      id: socket.id, // 儲存 Socket 連線 ID
      nickname: nickname, // 儲存檢查後的暱稱
      characterId: characterId, // 儲存檢查後的角色編號
      x: startX, // 儲存目前 X 座標
      z: startZ, // 儲存目前 Z 座標
      facing: startFacing, // 儲存目前面向弧度
      correctCount: 0, // 初始化答對題數為 0
      firstTryCount: 0, // 初始化第一次就答對題數為 0
      joinedAt: Date.now(), // 使用伺服器時間記錄玩家加入時間戳記
      finishedAt: null, // 初始化六題全對時間為 null
      finishOrder: null, // 初始化完成順序為 null
      durationMs: null // 初始化完成用時為 null
    }); // 結束玩家資料寫入

    socket.emit('joined', { id: socket.id, nickname: nickname, characterId: characterId, roundStartTime: roundStartTime }); // 回傳加入成功確認訊息給該玩家
    broadcastRank(); // 玩家加入造成排行榜人數變動，立即廣播最新 rank
  }); // 結束 join 事件監聽

  socket.on('move', (payload) => { // 監聽玩家送出 move（x、z、面向）更新位置
    const player = players.get(socket.id); // 取得記憶體中的玩家資料
    if (!player || !payload || typeof payload !== 'object') return; // 若玩家尚未加入或資料不合法則忽略

    player.x = clampNumber(toFiniteNumber(payload.x, player.x), MIN_X, MAX_X); // 檢查並更新合法範圍內的 X 座標
    player.z = clampNumber(toFiniteNumber(payload.z, player.z), MIN_Z, MAX_Z); // 檢查並更新合法範圍內的 Z 座標
    player.facing = clampNumber(toFiniteNumber(payload.facing, player.facing), -Math.PI * 2, Math.PI * 2); // 檢查並更新合法範圍內的面向角度
  }); // 結束 move 事件監聽

  socket.on('progress', (payload) => { // 監聽玩家送出 progress（答對題數、第一次就答對題數）
    const player = players.get(socket.id); // 取得記憶體中的玩家資料
    if (!player || !payload || typeof payload !== 'object') return; // 若玩家尚未加入或資料不合法則忽略

    const nextCorrect = toIntInRange(payload.correctCount, 0, MAX_QUESTIONS, player.correctCount); // 檢查答對題數必須介於 0 到 6
    const nextFirstTry = toIntInRange(payload.firstTryCount, 0, nextCorrect, player.firstTryCount); // 檢查第一次答對題數必須介於 0 到答對題數之間
    const changed = nextCorrect !== player.correctCount || nextFirstTry !== player.firstTryCount; // 檢查成績是否有實際變化

    player.correctCount = nextCorrect; // 更新答對題數
    player.firstTryCount = nextFirstTry; // 更新第一次就答對題數

    if (player.correctCount === MAX_QUESTIONS && player.finishedAt === null) { // 若剛好達成六題全對且尚未記錄完成時間
      const serverNow = Date.now(); // 取得伺服器目前時間以確保公平性
      finishCounter += 1; // 遞增本局完成順序名次
      player.finishedAt = serverNow; // 記錄伺服器完成時間戳記
      player.finishOrder = finishCounter; // 記錄第幾位完成順序
      player.durationMs = Math.max(0, serverNow - player.joinedAt); // 使用伺服器時間計算從加入到全對的用時（毫秒）
    } // 結束六題全對判斷

    if (changed) broadcastRank(); // 只要答題進度有變化就立即廣播最新 rank 排行榜
  }); // 結束 progress 事件監聽

  socket.on('reset', (payload) => { // 監聽老師送出 reset 指令並驗證密碼以清空開新一局
    const data = payload && typeof payload === 'object' ? payload : {}; // 確保傳入資料為物件格式
    const inputKey = typeof data.key === 'string' ? data.key : ''; // 讀取老師送來的密碼字串

    if (!TEACHER_KEY || inputKey !== TEACHER_KEY) { // 若伺服器未設定密碼或密碼比對失敗
      socket.emit('resetResult', { ok: false, message: '老師密碼錯誤，無法重置遊戲' }); // 回傳失敗訊息給發送者
      return; // 終止執行不清空資料
    } // 結束密碼驗證判斷

    finishCounter = 0; // 重置完成順序計數器
    roundStartTime = Date.now(); // 更新新一局的伺服器開始時間
    players.forEach((p) => { // 逐一清空所有在線玩家的答題進度與完成紀錄
      p.correctCount = 0; // 歸零答對題數
      p.firstTryCount = 0; // 歸零第一次就答對題數
      p.joinedAt = roundStartTime; // 以新一局開始時間作為新的計時起點
      p.finishedAt = null; // 清除完成時間
      p.finishOrder = null; // 清除完成順序
      p.durationMs = null; // 清除完成用時
    }); // 結束玩家紀錄清空迴圈

    socket.emit('resetResult', { ok: true, message: '已清空成績並開啟新一局' }); // 回傳重置成功給老師端
    io.emit('roundReset', { roundStartTime: roundStartTime }); // 廣播新一局開始事件通知所有玩家前端重置題目
    broadcastRank(); // 廣播清空後的最新 rank 排行榜
  }); // 結束 reset 事件監聽

  socket.on('disconnect', () => { // 監聽玩家離線事件
    if (players.delete(socket.id)) { // 從記憶體移除該離線玩家資料
      broadcastRank(); // 玩家名單變動時廣播最新 rank 排行榜
    } // 結束離線移除判斷
  }); // 結束 disconnect 事件監聽
}); // 結束 io connection 事件監聽

setInterval(() => { // 設定每 0.1 秒（100 毫秒）執行一次的定時廣播器
  if (players.size === 0) return; // 若目前無玩家在線則不發送空封包
  const positions = Array.from(players.values()).map((p) => ({ // 彙整所有玩家的位置與基本識別資訊
    id: p.id, // 玩家連線 ID
    nickname: p.nickname, // 玩家暱稱
    characterId: p.characterId, // 玩家角色編號
    x: p.x, // 玩家目前 X 座標
    z: p.z, // 玩家目前 Z 座標
    facing: p.facing // 玩家目前面向角度
  })); // 結束位置清單建立
  io.emit('players', positions); // 把所有玩家的位置廣播給大家
}, 100); // 設定間隔為 100 毫秒（0.1 秒）

server.listen(PORT, '0.0.0.0', () => { // 啟動 HTTP 與 Socket.IO 伺服器並綁定 0.0.0.0 以允許本機與區網 IP 連線
  console.log(`多人遊戲伺服器已啟動於埠號 ${PORT}`); // 在伺服器主控台印出啟動訊息
}); // 結束 server.listen 呼叫