// 宣告 Three.js 核心渲染器、場景與透視攝影機變數
let renderer; // Three.js WebGL 渲染器物件
let scene; // Three.js 3D 場景物件
let camera; // Three.js 透視攝影機物件

// 宣告控制透視攝影機視角與縮放的參數變數
const MIN_VIEW_SIZE = 18; // 定義最小縮放距離（最大放大倍率）
const MAX_VIEW_SIZE = 95; // 定義最大縮放距離（最大縮小倍率）
let viewSize = 38; // 攝影機縮放尺寸變數（配合 32 度窄視角，呈現貼近附圖的等角感）
let cameraAzimuth = Math.PI * 0.25; // 攝影機水平方位角（預設 45 度，從右上方斜俯視）
let cameraElevation = 36; // 攝影機俯視角度（範圍限制在 15 度到 50 度之間）
let targetPoint; // 攝影機注視的目標點座標（玩家生成後會平滑跟隨玩家）
let lastTime = 0; // 記錄上一幀的時間戳記以計算時間差
let zoomSlider = null; // 儲存螢幕右上方縮放滑軌 DOM 元素參考
let isInteractingWithUI = false; // 標記使用者是否正在操作 UI 介面，避免誤觸攝影機或移動
let isModalOpen = true; // 標記玩家角色設定視窗是否開啟中
let stampProgressEl = null; // 儲存螢幕左上方集章進度顯示 DOM 元素
let activeSpeechBubble = null; // 儲存目前顯示於平台角色上方的對話框 DOM 元素
let activeSpeechStation = null; // 儲存目前正在對話中的平台集章點資料
const SERVER_URL = 'https://cfchen58.synology.me:3443'; // 指定多人連線遠端主機網址（供 GitHub Pages 跨網域連線使用）
let socket = null; // 儲存 Socket.IO 客戶端連線物件
let mySocketId = null; // 儲存伺服器指派給本機玩家的連線 ID
let hasJoinedServer = false; // 標記本機玩家是否已送出 join 加入伺服器
let onlinePlayersEl = null; // 儲存螢幕右上方在線玩家與集章進度方框 DOM 元素
let onlineRankList = []; // 儲存伺服器廣播的最新在線玩家與集章進度清單
let onlinePlayersList = []; // 儲存伺服器廣播的 players 位置清單作為名稱備援
let lastMoveEmitTime = 0; // 記錄上一次傳送 move 位置封包的時間戳記
let isSocketConnected = false; // 標記目前是否已成功連上多人遊戲伺服器
let raycaster = null; // Three.js 射線偵測器，用於將滑鼠點擊轉換為 3D 地面座標
let pressPos = { x: 0, y: 0 }; // 記錄滑鼠按下時的螢幕座標，用來區分點擊移動與拖曳旋轉

// 宣告儲存玩家目前角色設定的物件，方便初始設定後隨時再次修改
let playerConfig = { // 定義玩家角色設定預設值
  nickname: '冒險者', // 預設玩家暱稱
  shirtColor: '#3d9970', // 預設上衣顏色
  hairColor: '#2b211e', // 預設頭髮顏色
  hasBackpack: true, // 預設背著背包
  hasPet: true // 預設帶著寵物
}; // 結束玩家預設設定物件

// p5.js 的初始化函式，於程式啟動時執行一次
function setup() { // 定義 p5.js setup 函式
  const p5Canvas = createCanvas(windowWidth, windowHeight); // 建立透明 2D p5.js 疊加畫布繪製平台上空白色膠囊標籤
  p5Canvas.style('position', 'fixed'); // 設定固定定位覆蓋於 3D 畫布上方
  p5Canvas.style('top', '0'); // 貼齊視窗上緣
  p5Canvas.style('left', '0'); // 貼齊視窗左緣
  p5Canvas.style('pointer-events', 'none'); // 讓滑鼠事件穿透至 3D 畫布，不影響拖曳與移動
  p5Canvas.style('z-index', '20'); // 疊加於 3D 畫布上方並低於懸浮按鈕與彈窗

  if (typeof THREE === 'undefined') { // 檢查 Three.js 是否已成功載入
    console.error('找不到 THREE，請確認 index.html 已正確引入 three.min.js'); // 在主控台顯示錯誤提示
    return; // 終止執行避免發生 ReferenceError
  } // 結束 THREE 存在檢查

  targetPoint = new THREE.Vector3(-8.5, 1.35, -8.5); // 初始化攝影機注視點對準綠色平台玩家出生位置
  raycaster = new THREE.Raycaster(); // 初始化 Three.js 射線偵測器
  scene = new THREE.Scene(); // 建立 Three.js 3D 場景
  scene.background = new THREE.Color(0x8ad2d8); // 設定背景色與淡青藍色水面一致，營造無邊際插畫空間感

  camera = new THREE.PerspectiveCamera(32, windowWidth / windowHeight, 0.1, 260); // 使用 32 度透視攝影機營造接近附圖的俐落等角感
  updateCameraPosition(); // 依照初始參數計算並設定攝影機位置

  renderer = new THREE.WebGLRenderer({ antialias: true }); // 建立開啟抗鋸齒的 WebGL 渲染器
  renderer.setSize(windowWidth, windowHeight); // 設定渲染器畫布大小符合視窗尺寸
  renderer.setPixelRatio(window.devicePixelRatio); // 設定高解析度螢幕的像素比
  renderer.shadowMap.enabled = true; // 開啟渲染器的陰影貼圖功能
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 設定陰影類型為柔和陰影 (PCFSoftShadowMap)
  document.body.appendChild(renderer.domElement); // 將 Three.js 的畫布 DOM 元素加入網頁中

  setupLighting(); // 呼叫函式設定明亮柔和的插畫風光源與陰影
  buildScene(scene); // 呼叫 scene.js 中的函式建立 5 座平台、石橋、建築、NPC 與馬車
  createZoomSliderUI(); // 在螢幕右上方建立可拖曳的「-縮小 / ＋放大」縮放滑軌介面
  createSettingsButtonUI(); // 在螢幕左上方建立「角色設定」按鈕供隨時修改角色
  createStampProgressUI(); // 在螢幕左上方建立集章進度顯示面板
  createOnlinePlayersUI(); // 在螢幕右上方建立半透明白色在線玩家與集章進度方框
  initMultiplayerSocket(); // 初始化並連線至多人遊戲伺服器
  openPlayerSetupModal(true); // 在進入時顯示玩家角色設定視窗
  lastTime = millis(); // 初始化上一幀時間為目前 p5 經過毫秒數
} // 結束 setup 函式

// 在螢幕左上方建立「角色設定」按鈕，讓玩家初始設定後隨時可再次修改角色
function createSettingsButtonUI() { // 定義建立角色設定按鈕的函式
  const btn = document.createElement('button'); // 建立懸浮設定按鈕
  btn.textContent = '⚙️ 角色設定'; // 設定按鈕文字
  btn.style.position = 'fixed'; // 設定固定定位於螢幕左上方
  btn.style.top = '18px'; // 距離螢幕上緣 18 像素
  btn.style.left = '18px'; // 距離螢幕左緣 18 像素
  btn.style.zIndex = '100'; // 確保顯示於 3D 畫布最上層
  btn.style.padding = '8px 16px'; // 設定按鈕內距
  btn.style.borderRadius = '999px'; // 設定膠囊型圓角
  btn.style.border = 'none'; // 移除預設邊框
  btn.style.background = 'rgba(255, 255, 255, 0.9)'; // 設定半透明白色底色
  btn.style.color = '#1e293b'; // 設定深灰藍文字顏色
  btn.style.fontSize = '14px'; // 設定字體大小
  btn.style.fontWeight = 'bold'; // 設定粗體字
  btn.style.fontFamily = 'sans-serif'; // 設定字體
  btn.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)'; // 加上柔和陰影
  btn.style.cursor = 'pointer'; // 顯示手指指標

  btn.addEventListener('mousedown', (e) => { // 攔截按鈕按下事件避免觸發畫布移動
    isInteractingWithUI = true; // 標記正在操作介面
    e.stopPropagation(); // 阻止事件冒泡至畫布
  }); // 結束 mousedown 監聽
  btn.addEventListener('click', (e) => { // 點擊時重新開啟角色設定視窗
    e.stopPropagation(); // 阻止事件冒泡
    openPlayerSetupModal(false); // 開啟修改角色設定視窗
  }); // 結束 click 監聽

  document.body.appendChild(btn); // 將設定按鈕加入網頁
} // 結束 createSettingsButtonUI 函式

// 在螢幕左上方建立集章進度顯示面板（顯示已集章數量與 5 枚集章狀態圓點）
function createStampProgressUI() { // 定義建立集章進度面板的函式
  stampProgressEl = document.createElement('div'); // 建立左上方集章進度膠囊容器
  stampProgressEl.style.position = 'fixed'; // 設定固定定位
  stampProgressEl.style.top = '18px'; // 與角色設定按鈕對齊上緣
  stampProgressEl.style.left = '144px'; // 放置於角色設定按鈕右側
  stampProgressEl.style.zIndex = '100'; // 確保顯示於 3D 與 p5 畫布上層
  stampProgressEl.style.display = 'flex'; // 使用彈性盒水平排列文字與集章圓點
  stampProgressEl.style.alignItems = 'center'; // 垂直置中對齊
  stampProgressEl.style.gap = '8px'; // 設定元件間距
  stampProgressEl.style.padding = '8px 16px'; // 設定內距
  stampProgressEl.style.borderRadius = '999px'; // 設定膠囊型圓角
  stampProgressEl.style.background = 'rgba(255, 255, 255, 0.92)'; // 設定半透明白色底色
  stampProgressEl.style.color = '#1e293b'; // 設定深灰藍文字顏色
  stampProgressEl.style.fontSize = '14px'; // 設定字體大小
  stampProgressEl.style.fontWeight = 'bold'; // 設定粗體字
  stampProgressEl.style.fontFamily = 'sans-serif'; // 設定字體
  stampProgressEl.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)'; // 加上柔和陰影
  stampProgressEl.style.userSelect = 'none'; // 防止誤選文字
  stampProgressEl.addEventListener('mousedown', (e) => e.stopPropagation()); // 防止點擊穿透到 3D 場景
  document.body.appendChild(stampProgressEl); // 將集章進度面板加入網頁
  updateStampProgressUI(); // 初始化顯示目前集章進度
} // 結束 createStampProgressUI 函式

// 更新左上角集章進度數字與圓點圖示的函式
function updateStampProgressUI() { // 定義更新集章進度的函式
  if (!stampProgressEl || typeof stampStations === 'undefined') return; // 若尚未初始化則返回
  const total = stampStations.length; // 取得總集章點數量（5 個）
  const done = stampStations.filter((s) => s.stamped).length; // 計算已完成蓋章的數量
  const dotsHtml = stampStations.map((s) => { // 為每個平台產生狀態圓點 HTML
    const bg = s.stamped ? '#22c55e' : '#cbd5e1'; // 已蓋章顯示綠色，未蓋章顯示淺灰色
    const mark = s.stamped ? '✓' : ''; // 已蓋章顯示勾勾記號
    return `<span title="${s.name}" style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:${bg};color:#fff;font-size:11px;font-weight:bold;">${mark}</span>`; // 回傳圓點標籤
  }).join(''); // 串接所有圓點
  stampProgressEl.innerHTML = `<span>🏅 集章進度：${done} / ${total}</span><span style="display:inline-flex;gap:4px;">${dotsHtml}</span>`; // 更新面板內容
} // 結束 updateStampProgressUI 函式

// 在螢幕右上方建立半透明白色方框，顯示目前一起在線的玩家名稱與集章進度
function createOnlinePlayersUI() { // 定義建立右上方在線玩家面板的函式
  onlinePlayersEl = document.createElement('div'); // 建立右上方半透明白色方框容器
  onlinePlayersEl.style.position = 'fixed'; // 設定固定定位於螢幕右上方
  onlinePlayersEl.style.top = '72px'; // 放置於右上方縮放滑軌正下方
  onlinePlayersEl.style.right = '18px'; // 距離螢幕右緣 18 像素
  onlinePlayersEl.style.zIndex = '100'; // 確保顯示於 3D 與 p5 畫布最上層
  onlinePlayersEl.style.width = '224px'; // 設定固定寬度
  onlinePlayersEl.style.maxHeight = '240px'; // 限制最大高度避免玩家過多時遮擋畫面
  onlinePlayersEl.style.overflowY = 'auto'; // 玩家數量多時允許垂直捲動
  onlinePlayersEl.style.padding = '12px 14px'; // 設定內部邊距
  onlinePlayersEl.style.borderRadius = '16px'; // 設定圓潤方框邊角
  onlinePlayersEl.style.background = 'rgba(255, 255, 255, 0.85)'; // 設定半透明白色底色
  onlinePlayersEl.style.backdropFilter = 'blur(6px)'; // 加上柔和毛玻璃效果
  onlinePlayersEl.style.boxShadow = '0 4px 16px rgba(0, 0, 0, 0.14)'; // 加上立體陰影
  onlinePlayersEl.style.color = '#1e293b'; // 設定深灰藍文字顏色
  onlinePlayersEl.style.fontFamily = 'sans-serif'; // 設定字體
  onlinePlayersEl.style.fontSize = '13px'; // 設定字體大小
  onlinePlayersEl.style.userSelect = 'none'; // 防止誤選文字
  onlinePlayersEl.addEventListener('mousedown', (e) => e.stopPropagation()); // 防止點擊穿透至 3D 畫布
  onlinePlayersEl.addEventListener('wheel', (e) => e.stopPropagation()); // 防止滾輪穿透至 3D 畫布
  document.body.appendChild(onlinePlayersEl); // 將方框加入網頁
  updateOnlinePlayersUI(); // 初始化顯示內容
} // 結束 createOnlinePlayersUI 函式

// 更新右上方半透明白色方框內的在線玩家名稱與集章進度列表
function updateOnlinePlayersUI() { // 定義更新在線玩家方框函式
  if (!onlinePlayersEl) return; // 若方框尚未建立則返回
  const totalStamps = typeof stampStations !== 'undefined' ? stampStations.length : 5; // 取得地圖總集章點數量

  if (!isSocketConnected) { // 若尚未連上多人伺服器則顯示離線提示與本機進度
    const localDone = typeof stampStations !== 'undefined' ? stampStations.filter((s) => s.stamped).length : 0; // 取得本機已蓋章數量
    onlinePlayersEl.innerHTML = `
      <div style="font-weight:bold;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">
        <span>👥 在線玩家</span>
        <span style="font-size:11px;color:#ef4444;">未連線</span>
      </div>
      <div style="display:flex;justify-content:space-between;padding:4px 0;border-top:1px solid rgba(148,163,184,0.25);">
        <span>${playerConfig.nickname} (本機)</span>
        <span style="font-weight:bold;color:#1d4ed8;">${localDone} / ${totalStamps}</span>
      </div>
      <div style="font-size:11px;color:#64748b;margin-top:4px;">無法連至多人主機，請確認伺服器已啟動</div>
    `; // 更新未連線狀態顯示
    return; // 結束未連線處理
  } // 結束連線檢查

  const sourceList = onlineRankList.length > 0 ? onlineRankList : onlinePlayersList; // 優先使用 rank 清單，若尚無 rank 則使用 players 清單
  const rowsHtml = sourceList.map((p) => { // 逐一產生每位在線玩家的名稱與集章進度列
    const pid = p.id || p.socketId || p.uid; // 相容不同伺服器的玩家 ID 欄位
    const isMe = Boolean(pid && mySocketId && pid === mySocketId); // 判斷是否為自己
    const matchedPlayer = pid ? onlinePlayersList.find((op) => (op.id || op.socketId || op.uid) === pid) : null; // 從 players 清單查找備援名稱
    const candidates = [p.nickname, p.name, p.nick, p.playerName, p.userName, p.username, p.displayName, matchedPlayer && matchedPlayer.nickname, matchedPlayer && matchedPlayer.name]; // 收集所有可能的名稱欄位
    const validName = candidates.find((v) => typeof v === 'string' && v.trim() && v.trim() !== 'undefined' && v.trim() !== 'null'); // 過濾空值與字串化的 undefined
    const rawName = isMe ? (playerConfig.nickname || validName || '冒險者') : (validName ? validName.trim() : '冒險者'); // 本機玩家永遠優先顯示設定的暱稱
    const nameLabel = isMe ? `${rawName} (我)` : rawName; // 標示自己方便辨識
    const rawCorrect = p.correctCount !== undefined ? p.correctCount : (p.correct !== undefined ? p.correct : (p.score || 0)); // 相容多種答對題數欄位名稱
    const doneCount = Math.min(totalStamps, rawCorrect); // 取得該玩家目前集章數
    const doneStyle = doneCount >= totalStamps ? 'color:#16a34a;font-weight:bold;' : 'color:#1d4ed8;font-weight:bold;'; // 集滿顯示綠色，否則藍色
    const rowBg = isMe ? 'background:rgba(59,130,246,0.1);border-radius:8px;padding:4px 6px;' : 'padding:4px 6px;'; // 高亮自己那一列
    return `<div style="display:flex;justify-content:space-between;align-items:center;${rowBg}margin-top:3px;">
      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:135px;">${nameLabel}</span>
      <span style="${doneStyle}">${doneCount} / ${totalStamps}</span>
    </div>`; // 回傳該玩家列 HTML
  }).join(''); // 串接所有玩家列

  onlinePlayersEl.innerHTML = `
    <div style="font-weight:bold;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(148,163,184,0.3);padding-bottom:5px;">
      <span>👥 在線玩家 (${sourceList.length})</span>
      <span style="font-size:11px;color:#16a34a;">● 已連線</span>
    </div>
    ${rowsHtml || '<div style="color:#64748b;font-size:12px;">等待玩家加入中...</div>'}
  `; // 更新方框內容
} // 結束 updateOnlinePlayersUI 函式

// 依據玩家自訂上衣顏色估算對應的角色編號傳給伺服器
function getCharacterIdFromColor(hexColor) { // 定義顏色轉角色編號函式
  let hash = 0; // 初始化雜湊值
  for (let i = 0; i < hexColor.length; i++) { // 逐字元計算簡單雜湊
    hash = (hash * 31 + hexColor.charCodeAt(i)) % 20; // 限制於 0 到 19 範圍內
  } // 結束字元迴圈
  return hash; // 回傳角色編號
} // 結束 getCharacterIdFromColor 函式

// 傳送 join 事件加入多人遊戲伺服器或更新角色暱稱與編號
function emitPlayerJoin() { // 定義送出 join 事件的函式
  if (!socket || !socket.connected) return; // 若尚未連線則略過
  const pos = playerMesh ? playerMesh.position : { x: -8.5, z: -8.5 }; // 取得目前玩家座標
  const facing = playerMesh ? playerMesh.rotation.y : 0; // 取得目前玩家面向角度
  const safeNick = (playerConfig && typeof playerConfig.nickname === 'string' && playerConfig.nickname.trim()) ? playerConfig.nickname.trim() : '冒險者'; // 確保送出的暱稱非空且非 undefined
  socket.emit('join', { // 傳送 join 封包至伺服器（同時帶上常見暱稱欄位名稱以相容遠端主機）
    nickname: safeNick, // 玩家暱稱（主要欄位）
    name: safeNick, // 玩家名稱（備援相容欄位）
    nick: safeNick, // 簡短暱稱（備援相容欄位）
    playerName: safeNick, // 玩家姓名（備援相容欄位）
    userName: safeNick, // 使用者名稱（備援相容欄位）
    characterId: getCharacterIdFromColor(playerConfig.shirtColor), // 角色編號
    charId: getCharacterIdFromColor(playerConfig.shirtColor), // 角色編號（備援欄位）
    x: pos.x, // 初始 X 座標
    z: pos.z, // 初始 Z 座標
    facing: facing // 初始面向角度
  }); // 結束 join 封包傳送
  hasJoinedServer = true; // 標記已完成加入
} // 結束 emitPlayerJoin 函式

// 傳送 progress 事件同步目前集章答對進度至伺服器
function emitPlayerProgress() { // 定義送出 progress 事件的函式
  if (!socket || !socket.connected || !hasJoinedServer || typeof stampStations === 'undefined') return; // 確認已連線且已加入
  const correctCount = stampStations.filter((s) => s.stamped).length; // 計算已集章答對題數
  const firstTryCount = stampStations.filter((s) => s.firstTryStamped).length; // 計算第一次就答對題數
  socket.emit('progress', { correctCount: correctCount, firstTryCount: firstTryCount }); // 傳送進度封包至伺服器
} // 結束 emitPlayerProgress 函式

// 初始化 Socket.IO 連線並監聽伺服器廣播的其他玩家位置與排行榜
function initMultiplayerSocket() { // 定義初始化多人連線的函式
  if (typeof io === 'undefined') return; // 若未載入 Socket.IO 客戶端則直接返回
  const urlParams = new URLSearchParams(window.location.search); // 解析網址查詢參數以便手動覆寫伺服器網址
  const serverUrl = urlParams.get('server') || window.MULTIPLAYER_SERVER_URL || SERVER_URL; // 預設連線至遠端多人主機 SERVER_URL
  socket = io(serverUrl); // 建立 Socket.IO 連線至指定多人主機

  socket.on('connect', () => { // 監聽連線成功事件
    isSocketConnected = true; // 標記已連線
    mySocketId = socket.id; // 記錄本機 Socket ID
    if (playerMesh) emitPlayerJoin(); // 若玩家已建立角色則立即送出 join 加入
    updateOnlinePlayersUI(); // 更新右上方在線玩家狀態
  }); // 結束 connect 事件監聽

  socket.on('joined', (data) => { // 監聽伺服器確認加入事件
    if (data && data.id) mySocketId = data.id; // 同步本機 ID
    emitPlayerProgress(); // 同步目前集章進度
  }); // 結束 joined 事件監聽

  socket.on('players', (list) => { // 監聽伺服器每 0.1 秒廣播的所有玩家位置
    const arr = Array.isArray(list) ? list : (list && typeof list === 'object' ? Object.values(list) : []); // 相容陣列與物件格式
    onlinePlayersList = arr; // 記錄最新在線玩家位置與名稱清單
    if (typeof syncRemotePlayers === 'function' && scene) { // 確保場景與同步函式存在
      syncRemotePlayers(scene, arr, mySocketId); // 更新畫面中其他玩家的 3D 模型與位置
    } // 結束同步判斷
    if (onlineRankList.length === 0) updateOnlinePlayersUI(); // 若尚未收到 rank 則先以 players 清單顯示在線玩家
  }); // 結束 players 事件監聽

  socket.on('rank', (list) => { // 監聽伺服器廣播的最新排行榜與在線玩家進度
    const arr = Array.isArray(list) ? list : (list && typeof list === 'object' ? Object.values(list) : []); // 相容陣列與物件格式
    onlineRankList = arr; // 更新在線玩家進度陣列
    updateOnlinePlayersUI(); // 更新右上方半透明白色方框顯示
  }); // 結束 rank 事件監聽

  socket.on('roundReset', () => { // 監聽老師重置新一局事件
    if (typeof resetAllStampsLocal === 'function') resetAllStampsLocal(); // 清空本地集章與角色腳下圓圈顏色
    updateStampProgressUI(); // 更新左上方集章進度歸零
    updateOnlinePlayersUI(); // 更新右上方在線玩家進度
  }); // 結束 roundReset 事件監聽

  socket.on('disconnect', () => { // 監聽斷線事件
    isSocketConnected = false; // 標記已斷線
    hasJoinedServer = false; // 重置加入狀態
    updateOnlinePlayersUI(); // 更新右上方狀態提示
  }); // 結束 disconnect 事件監聽
} // 結束 initMultiplayerSocket 函式

// 產生數學四則運算選擇題（含加減乘除與四個不重複選項）
function generateArithmeticQuestion() { // 定義產生數學四則運算考題的函式
  const mode = Math.floor(Math.random() * 4); // 隨機選擇 4 種四則混合題型
  let text = ''; // 初始化題目算式文字
  let ans = 0; // 初始化正確答案數值

  if (mode === 0) { // 題型 1：a + b × c（先乘除後加減）
    const a = 3 + Math.floor(Math.random() * 15); // 隨機數 a
    const b = 2 + Math.floor(Math.random() * 8); // 隨機數 b
    const c = 2 + Math.floor(Math.random() * 8); // 隨機數 c
    ans = a + b * c; // 計算正解
    text = `${a} + ${b} × ${c} = ？`; // 組合題目文字
  } else if (mode === 1) { // 題型 2：a × b - c（先乘後減）
    const a = 3 + Math.floor(Math.random() * 8); // 隨機數 a
    const b = 3 + Math.floor(Math.random() * 7); // 隨機數 b
    const c = 1 + Math.floor(Math.random() * (a * b - 2)); // 確保結果為正整數
    ans = a * b - c; // 計算正解
    text = `${a} × ${b} - ${c} = ？`; // 組合題目文字
  } else if (mode === 2) { // 題型 3：(a + b) ÷ c（括號與整除）
    const c = 2 + Math.floor(Math.random() * 7); // 隨機除數 c
    const q = 2 + Math.floor(Math.random() * 9); // 隨機商數 q
    const total = c * q; // 計算被除數總和確保整除
    const a = 1 + Math.floor(Math.random() * (total - 1)); // 拆出加數 a
    const b = total - a; // 計算加數 b
    ans = q; // 正解即為商數
    text = `(${a} + ${b}) ÷ ${c} = ？`; // 組合題目文字
  } else { // 題型 4：a ÷ b + c（先除後加）
    const b = 2 + Math.floor(Math.random() * 7); // 隨機除數 b
    const q = 2 + Math.floor(Math.random() * 8); // 隨機商數 q
    const a = b * q; // 計算被除數 a 確保整除
    const c = 2 + Math.floor(Math.random() * 14); // 隨機加數 c
    ans = q + c; // 計算正解
    text = `${a} ÷ ${b} + ${c} = ？`; // 組合題目文字
  } // 結束題型判斷

  const optionSet = new Set([ans]); // 使用 Set 確保四個選項皆不重複
  while (optionSet.size < 4) { // 補足另外三個干擾選項
    const offset = (Math.floor(Math.random() * 9) + 1) * (Math.random() < 0.5 ? 1 : -1); // 產生接近正解的干擾偏移量
    const candidate = ans + offset; // 計算候選選項
    if (candidate >= 0) optionSet.add(candidate); // 保持選項為非負整數
  } // 結束干擾選項產生迴圈

  const options = Array.from(optionSet); // 轉換為陣列
  for (let i = options.length - 1; i > 0; i--) { // 使用 Fisher-Yates 洗牌打亂選項順序
    const j = Math.floor(Math.random() * (i + 1)); // 隨機交換索引
    [options[i], options[j]] = [options[j], options[i]]; // 交換兩個選項位置
  } // 結束洗牌迴圈

  return { text, answer: ans, options }; // 回傳題目、正確答案與四個選項
} // 結束 generateArithmeticQuestion 函式

// 顯示全部 5 個集章皆已集滿的完成祝賀視窗
function openAllStampsCompleteModal() { // 定義集章完成視窗函式
  if (document.getElementById('stamp-complete-overlay')) return; // 避免重複開啟
  isModalOpen = true; // 暫停場景點擊互動

  const overlay = document.createElement('div'); // 建立全螢幕半透明遮罩
  overlay.id = 'stamp-complete-overlay'; // 設定識別 ID
  overlay.style.position = 'fixed'; // 固定定位
  overlay.style.inset = '0'; // 四邊貼齊視窗
  overlay.style.zIndex = '260'; // 顯示於最上層
  overlay.style.background = 'rgba(15, 23, 42, 0.55)'; // 半透明深色遮罩
  overlay.style.backdropFilter = 'blur(4px)'; // 背景模糊
  overlay.style.display = 'flex'; // 彈性盒置中
  overlay.style.alignItems = 'center'; // 垂直置中
  overlay.style.justifyContent = 'center'; // 水平置中
  overlay.style.fontFamily = 'sans-serif'; // 設定字體

  const card = document.createElement('div'); // 建立祝賀卡片
  card.style.background = '#ffffff'; // 純白底色
  card.style.padding = '28px 32px'; // 設定內距
  card.style.borderRadius = '20px'; // 設定圓角
  card.style.width = '340px'; // 設定寬度
  card.style.textAlign = 'center'; // 文字置中
  card.style.boxShadow = '0 20px 45px rgba(0, 0, 0, 0.28)'; // 立體陰影
  card.style.color = '#1e293b'; // 深灰藍文字

  card.innerHTML = `
    <div style="font-size:48px;margin-bottom:10px;">🎉</div>
    <h2 style="margin:0 0 10px 0;font-size:22px;color:#15803d;">集章全部完成！</h2>
    <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#334155;">恭喜 <strong>${playerConfig.nickname}</strong> 成功收集「天空之城、地下城、城堡、教堂、集市」全部 5 個平台印章！</p>
  `; // 填入完成訊息內容

  const okBtn = document.createElement('button'); // 建立確認關閉按鈕
  okBtn.textContent = '太棒了！繼續逛逛'; // 設定按鈕文字
  okBtn.style.padding = '10px 24px'; // 設定內距
  okBtn.style.border = 'none'; // 移除邊框
  okBtn.style.borderRadius = '999px'; // 膠囊圓角
  okBtn.style.background = '#16a34a'; // 鮮明綠色底色
  okBtn.style.color = '#ffffff'; // 白色文字
  okBtn.style.fontSize = '15px'; // 設定字體大小
  okBtn.style.fontWeight = 'bold'; // 設定粗體
  okBtn.style.cursor = 'pointer'; // 手指指標
  okBtn.addEventListener('click', () => { // 點擊關閉完成視窗
    isModalOpen = false; // 恢復場景操作
    overlay.remove(); // 移除視窗
  }); // 結束點擊事件

  card.appendChild(okBtn); // 加入按鈕
  overlay.appendChild(card); // 加入卡片
  overlay.addEventListener('mousedown', (e) => e.stopPropagation()); // 防止點擊穿透
  overlay.addEventListener('wheel', (e) => e.stopPropagation()); // 防止滾輪穿透
  document.body.appendChild(overlay); // 顯示祝賀視窗
} // 結束 openAllStampsCompleteModal 函式

// 輔助函式：在平台角色頭頂上方建立附帶向下箭頭的白色對話框外殼
function createCharacterSpeechBubble(station) { // 定義建立角色頭頂對話框外殼的函式
  const existing = document.getElementById('npc-speech-bubble'); // 檢查是否已有舊的對話框
  if (existing) existing.remove(); // 若有則先移除避免重疊

  const bubble = document.createElement('div'); // 建立懸浮於角色頭頂的對話框容器
  bubble.id = 'npc-speech-bubble'; // 設定識別 ID
  bubble.style.position = 'fixed'; // 使用固定定位配合每幀 3D 投影更新螢幕座標
  bubble.style.zIndex = '240'; // 顯示於畫布與膠囊標籤最上層
  bubble.style.width = '280px'; // 設定對話框寬度
  bubble.style.background = '#ffffff'; // 設定純白對話框底色
  bubble.style.padding = '16px 18px'; // 設定內距
  bubble.style.borderRadius = '18px'; // 設定圓潤對話框邊角
  bubble.style.border = '2px solid #93c5fd'; // 加上柔和藍色對話框邊線
  bubble.style.boxShadow = '0 14px 32px rgba(15, 23, 42, 0.25)'; // 加上立體陰影
  bubble.style.color = '#1e293b'; // 設定深灰藍文字顏色
  bubble.style.fontFamily = 'sans-serif'; // 設定字體
  bubble.style.textAlign = 'center'; // 文字置中對齊
  bubble.style.transform = 'translate(-50%, calc(-100% - 16px))'; // 以底部中心對齊角色頭頂上方

  const tailBorder = document.createElement('div'); // 建立對話框底部藍色外框三角尾巴
  tailBorder.style.position = 'absolute'; // 絕對定位於對話框正下方
  tailBorder.style.left = '50%'; // 水平置中
  tailBorder.style.bottom = '-13px'; // 突出於對話框底緣
  tailBorder.style.transform = 'translateX(-50%)'; // 精準水平置中
  tailBorder.style.width = '0'; // 寬度設為 0 製作三角形
  tailBorder.style.height = '0'; // 高度設為 0 製作三角形
  tailBorder.style.borderLeft = '11px solid transparent'; // 左側透明邊
  tailBorder.style.borderRight = '11px solid transparent'; // 右側透明邊
  tailBorder.style.borderTop = '12px solid #93c5fd'; // 頂部藍色三角邊框
  bubble.appendChild(tailBorder); // 將三角外框加入對話框

  const tailFill = document.createElement('div'); // 建立對話框底部白色實心三角尾巴
  tailFill.style.position = 'absolute'; // 絕對定位於對話框正下方
  tailFill.style.left = '50%'; // 水平置中
  tailFill.style.bottom = '-10px'; // 略微上移露出外框線
  tailFill.style.transform = 'translateX(-50%)'; // 精準水平置中
  tailFill.style.width = '0'; // 寬度設為 0
  tailFill.style.height = '0'; // 高度設為 0
  tailFill.style.borderLeft = '10px solid transparent'; // 左側透明邊
  tailFill.style.borderRight = '10px solid transparent'; // 右側透明邊
  tailFill.style.borderTop = '11px solid #ffffff'; // 頂部純白三角形填滿
  bubble.appendChild(tailFill); // 將白色三角尾巴加入對話框

  const badge = document.createElement('div'); // 建立平台名稱小標籤
  badge.textContent = `💬 ${station.name}`; // 顯示平台名稱
  badge.style.display = 'inline-block'; // 行內區塊
  badge.style.padding = '3px 10px'; // 內距
  badge.style.borderRadius = '999px'; // 膠囊圓角
  badge.style.background = '#eff6ff'; // 淺藍底色
  badge.style.color = '#1d4ed8'; // 深藍文字
  badge.style.fontSize = '12px'; // 字體大小
  badge.style.fontWeight = 'bold'; // 粗體
  badge.style.marginBottom = '8px'; // 下邊距
  bubble.appendChild(badge); // 加入對話框

  bubble.addEventListener('mousedown', (e) => e.stopPropagation()); // 防止點擊穿透到 3D 場景
  bubble.addEventListener('wheel', (e) => e.stopPropagation()); // 防止滾輪穿透到 3D 場景
  document.body.appendChild(bubble); // 將對話框加入網頁
  activeSpeechBubble = bubble; // 儲存目前對話框 DOM 參考
  activeSpeechStation = station; // 記錄目前對話中的集章點
  updateSpeechBubblePosition(); // 立即定位到平台角色頭頂上方
  return bubble; // 回傳建立完成的對話框容器
} // 結束 createCharacterSpeechBubble 函式

// 輔助函式：關閉目前角色頭頂上的對話框並恢復場景互動
function closeCharacterSpeechBubble() { // 定義關閉對話框函式
  if (activeSpeechBubble) { // 若有開啟中的對話框
    activeSpeechBubble.remove(); // 從網頁移除
    activeSpeechBubble = null; // 清空參考
  } // 結束移除判斷
  activeSpeechStation = null; // 清空對話站點
  isModalOpen = false; // 恢復場景互動
} // 結束 closeCharacterSpeechBubble 函式

// 第一步：在平台角色上方先顯示「歡迎 XX 來到 OO！」對話框，點擊後再彈出問題方框
function openNpcQuizModal(station) { // 定義開啟角色歡迎對話框的函式
  if (document.getElementById('npc-speech-bubble') || document.getElementById('npc-quiz-overlay')) return; // 若已有對話或考題開啟中則不重複建立
  isModalOpen = true; // 暫停場景點擊移動與縮放

  const bubble = createCharacterSpeechBubble(station); // 在平台角色頭頂上方建立對話框

  const greetingEl = document.createElement('p'); // 建立平台角色打招呼文字段落
  greetingEl.textContent = `「歡迎 ${playerConfig.nickname} 來到 ${station.name}！」`; // 顯示指定格式的歡迎詞
  greetingEl.style.margin = '0 0 12px 0'; // 設定邊距
  greetingEl.style.fontSize = '15px'; // 字體大小
  greetingEl.style.fontWeight = 'bold'; // 粗體
  greetingEl.style.lineHeight = '1.5'; // 行高
  bubble.appendChild(greetingEl); // 加入對話框

  const nextBtn = document.createElement('button'); // 建立繼續按鈕以彈出問題方框
  nextBtn.textContent = '繼續'; // 設定按鈕文字
  nextBtn.style.padding = '7px 22px'; // 設定內距
  nextBtn.style.border = 'none'; // 移除邊框
  nextBtn.style.borderRadius = '999px'; // 膠囊圓角
  nextBtn.style.background = '#3b82f6'; // 亮藍色按鈕
  nextBtn.style.color = '#ffffff'; // 白色文字
  nextBtn.style.fontSize = '13px'; // 字體大小
  nextBtn.style.fontWeight = 'bold'; // 粗體
  nextBtn.style.cursor = 'pointer'; // 手指指標
  nextBtn.addEventListener('click', () => { // 點擊繼續後關閉歡迎對話並彈出問題方框
    if (activeSpeechBubble) { // 移除第一步的歡迎對話框
      activeSpeechBubble.remove(); // 從網頁移除
      activeSpeechBubble = null; // 清空參考
    } // 結束移除歡迎對話框
    openArithmeticQuestionBox(station); // 彈出數學四則運算問題方框
  }); // 結束點擊事件
  bubble.appendChild(nextBtn); // 將繼續按鈕加入對話框
  updateSpeechBubblePosition(); // 依最終高度重新定位對話框
} // 結束 openNpcQuizModal 函式

// 第二步：彈出數學四則運算問題的方框，答題後問題框消失並顯示第三步對話結果
function openArithmeticQuestionBox(station) { // 定義彈出問題方框的函式
  const question = generateArithmeticQuestion(); // 隨機產生一道數學四則運算四選一考題

  const overlay = document.createElement('div'); // 建立問題方框半透明遮罩
  overlay.id = 'npc-quiz-overlay'; // 設定識別 ID
  overlay.style.position = 'fixed'; // 固定定位
  overlay.style.inset = '0'; // 四邊貼齊視窗
  overlay.style.zIndex = '250'; // 顯示於最上層
  overlay.style.background = 'rgba(15, 23, 42, 0.45)'; // 柔和深色遮罩
  overlay.style.backdropFilter = 'blur(4px)'; // 背景模糊
  overlay.style.display = 'flex'; // 彈性盒置中
  overlay.style.alignItems = 'center'; // 垂直置中
  overlay.style.justifyContent = 'center'; // 水平置中
  overlay.style.fontFamily = 'sans-serif'; // 設定字體

  const card = document.createElement('div'); // 建立問題方框卡片容器
  card.style.background = '#ffffff'; // 純白底色
  card.style.padding = '22px 26px'; // 內距
  card.style.borderRadius = '20px'; // 圓角
  card.style.width = '330px'; // 固定寬度
  card.style.boxShadow = '0 18px 42px rgba(0, 0, 0, 0.28)'; // 立體陰影
  card.style.color = '#1e293b'; // 深灰藍文字

  const qTitle = document.createElement('div'); // 建立題目提示標籤
  qTitle.textContent = `📝 ${station.name} 集章考題（請選擇正確答案）`; // 顯示平台名稱與提示
  qTitle.style.fontSize = '13px'; // 字體大小
  qTitle.style.fontWeight = 'bold'; // 粗體
  qTitle.style.color = '#1d4ed8'; // 深藍文字
  qTitle.style.marginBottom = '10px'; // 下邊距
  qTitle.style.textAlign = 'center'; // 置中
  card.appendChild(qTitle); // 加入卡片

  const qExpr = document.createElement('div'); // 建立算式文字顯示區
  qExpr.textContent = question.text; // 顯示四則運算題目
  qExpr.style.fontSize = '24px'; // 大字體方便閱讀
  qExpr.style.fontWeight = 'bold'; // 粗體
  qExpr.style.textAlign = 'center'; // 置中
  qExpr.style.color = '#0f172a'; // 深色算式
  qExpr.style.background = '#f8fafc'; // 淺灰藍底色
  qExpr.style.border = '1px solid #e2e8f0'; // 細框線
  qExpr.style.borderRadius = '12px'; // 圓角
  qExpr.style.padding = '12px'; // 內距
  qExpr.style.marginBottom = '14px'; // 下邊距
  card.appendChild(qExpr); // 加入卡片

  const optionsGrid = document.createElement('div'); // 建立四個選項按鈕格線容器
  optionsGrid.style.display = 'grid'; // 使用 Grid 排列 2x2 選項
  optionsGrid.style.gridTemplateColumns = '1fr 1fr'; // 兩欄等寬
  optionsGrid.style.gap = '10px'; // 按鈕間距
  card.appendChild(optionsGrid); // 加入卡片

  const labels = ['A', 'B', 'C', 'D']; // 定義四個選項代號
  question.options.forEach((optVal, idx) => { // 逐一建立四個選項按鈕
    const optBtn = document.createElement('button'); // 建立選項按鈕
    optBtn.textContent = `${labels[idx]}. ${optVal}`; // 顯示選項代號與數值
    optBtn.style.padding = '11px 8px'; // 內距
    optBtn.style.borderRadius = '10px'; // 圓角
    optBtn.style.border = '1px solid #cbd5e1'; // 邊框
    optBtn.style.background = '#ffffff'; // 白色底色
    optBtn.style.color = '#1e293b'; // 深色文字
    optBtn.style.fontSize = '16px'; // 字體大小
    optBtn.style.fontWeight = 'bold'; // 粗體
    optBtn.style.cursor = 'pointer'; // 手指指標

    optBtn.addEventListener('click', () => { // 監聽玩家答題事件
      overlay.remove(); // 答完題目後立即讓問題框消失
      const isCorrect = optVal === question.answer; // 判斷是否答對
      showResultSpeechBubble(station, isCorrect); // 在平台角色上方顯示第三步結果對話框
    }); // 結束選項點擊監聽

    optionsGrid.appendChild(optBtn); // 將選項按鈕加入格線容器
  }); // 結束選項建立迴圈

  overlay.appendChild(card); // 將問題方框加入遮罩
  overlay.addEventListener('mousedown', (e) => e.stopPropagation()); // 防止點擊穿透到 3D 場景
  overlay.addEventListener('wheel', (e) => e.stopPropagation()); // 防止滾輪穿透到 3D 場景
  document.body.appendChild(overlay); // 顯示問題方框
} // 結束 openArithmeticQuestionBox 函式

// 第三步：問題框消失後，在平台角色上方顯示答對或答錯的結語對話框
function showResultSpeechBubble(station, isCorrect) { // 定義顯示結果對話框的函式
  const bubble = createCharacterSpeechBubble(station); // 在平台角色頭頂上方建立對話框

  if (isCorrect) { // 若答對了
    markStationStamped(station.id, true); // 蓋章並將平台角色下方圓圈改為綠色
    updateStampProgressUI(); // 左上角集章進度 +1
    emitPlayerProgress(); // 將最新集章進度同步傳送給多人伺服器

    const icon = document.createElement('div'); // 建立蓋章成功圖示
    icon.textContent = '💮 蓋章成功！'; // 顯示蓋章記號
    icon.style.fontSize = '20px'; // 大字體
    icon.style.fontWeight = 'bold'; // 粗體
    icon.style.color = '#16a34a'; // 綠色
    icon.style.marginBottom = '6px'; // 下邊距
    bubble.appendChild(icon); // 加入對話框

    const msg = document.createElement('p'); // 建立答對後角色回覆訊息
    msg.textContent = `「希望您在 ${station.name} 玩得愉快～」`; // 顯示指定祝賀語
    msg.style.margin = '0 0 12px 0'; // 邊距
    msg.style.fontSize = '14px'; // 字體大小
    msg.style.fontWeight = 'bold'; // 粗體
    msg.style.color = '#15803d'; // 深綠色
    bubble.appendChild(msg); // 加入對話框

    const closeBtn = document.createElement('button'); // 建立確認按鈕
    closeBtn.textContent = '收下印章'; // 設定按鈕文字
    closeBtn.style.padding = '7px 22px'; // 內距
    closeBtn.style.border = 'none'; // 移除邊框
    closeBtn.style.borderRadius = '999px'; // 膠囊圓角
    closeBtn.style.background = '#16a34a'; // 綠色按鈕
    closeBtn.style.color = '#ffffff'; // 白色文字
    closeBtn.style.fontSize = '13px'; // 字體大小
    closeBtn.style.fontWeight = 'bold'; // 粗體
    closeBtn.style.cursor = 'pointer'; // 手指指標
    closeBtn.addEventListener('click', () => { // 點擊關閉對話框並檢查是否集滿全部 5 個
      closeCharacterSpeechBubble(); // 關閉角色上方對話框
      const allDone = stampStations.every((s) => s.stamped); // 檢查是否全部 5 個平台都已蓋章
      if (allDone) openAllStampsCompleteModal(); // 若全部集滿則顯示完成訊息視窗
    }); // 結束確認按鈕事件
    bubble.appendChild(closeBtn); // 加入對話框
  } else { // 若答錯了
    station.attempted = true; // 標記該集章點已曾答錯，後續答對不計入第一次答對
    const crossIcon = document.createElement('div'); // 建立打叉符號元素
    crossIcon.textContent = '❌'; // 顯示醒目的紅色打叉符號
    crossIcon.style.fontSize = '32px'; // 放大打叉符號
    crossIcon.style.marginBottom = '6px'; // 下邊距
    bubble.appendChild(crossIcon); // 加入對話框

    const msg = document.createElement('p'); // 建立答錯後角色回覆訊息
    msg.textContent = '「期待下次再見！」'; // 顯示指定訊息
    msg.style.margin = '0 0 12px 0'; // 邊距
    msg.style.fontSize = '14px'; // 字體大小
    msg.style.fontWeight = 'bold'; // 粗體
    msg.style.color = '#dc2626'; // 紅色文字
    bubble.appendChild(msg); // 加入對話框

    const closeBtn = document.createElement('button'); // 建立關閉按鈕
    closeBtn.textContent = '關閉'; // 設定按鈕文字
    closeBtn.style.padding = '7px 22px'; // 內距
    closeBtn.style.border = 'none'; // 移除邊框
    closeBtn.style.borderRadius = '999px'; // 膠囊圓角
    closeBtn.style.background = '#64748b'; // 灰藍按鈕
    closeBtn.style.color = '#ffffff'; // 白色文字
    closeBtn.style.fontSize = '13px'; // 字體大小
    closeBtn.style.fontWeight = 'bold'; // 粗體
    closeBtn.style.cursor = 'pointer'; // 手指指標
    closeBtn.addEventListener('click', closeCharacterSpeechBubble); // 點擊關閉對話框
    bubble.appendChild(closeBtn); // 加入對話框
  } // 結束答對答錯判斷

  updateSpeechBubblePosition(); // 依最終內容高度重新定位對話框
} // 結束 showResultSpeechBubble 函式

// 每幀將對話框定位於平台角色頭頂正上方並避免超出螢幕邊界
function updateSpeechBubblePosition() { // 定義更新對話框螢幕位置的函式
  if (!activeSpeechBubble || !activeSpeechStation || !camera) return; // 若目前無開啟對話框則返回
  const headY = activeSpeechStation.id === 'dungeon' ? 3.1 : 2.45; // 依打鐵人 1.5 倍體型或一般角色設定頭頂高度
  const headWorld = new THREE.Vector3(activeSpeechStation.npcX, headY, activeSpeechStation.npcZ); // 取得角色頭頂 3D 座標
  const proj = headWorld.project(camera); // 投影為標準化螢幕座標
  let sx = (proj.x * 0.5 + 0.5) * windowWidth; // 換算為視窗 X 像素座標
  let sy = (-proj.y * 0.5 + 0.5) * windowHeight; // 換算為視窗 Y 像素座標
  const bubbleH = activeSpeechBubble.offsetHeight || 260; // 取得目前對話框實際高度
  sx = constrain(sx, 175, windowWidth - 175); // 限制水平座標避免對話框左右切邊
  sy = constrain(sy, bubbleH + 28, windowHeight - 24); // 限制垂直座標避免對話框超出螢幕上方
  activeSpeechBubble.style.left = `${sx}px`; // 套用水平位置
  activeSpeechBubble.style.top = `${sy}px`; // 套用垂直位置
} // 結束 updateSpeechBubblePosition 函式

// 開啟玩家角色設定選項視窗（初始設定與後續修改共用，會自動帶入目前設定）
function openPlayerSetupModal(isInitial) { // 定義開啟玩家設定視窗的函式
  if (document.getElementById('player-setup-overlay')) return; // 若視窗已開啟則不重複建立
  isModalOpen = true; // 標記設定視窗開啟中，暫停畫布點擊與縮放

  const overlay = document.createElement('div'); // 建立全螢幕半透明遮罩層
  overlay.id = 'player-setup-overlay'; // 設定識別 ID 避免重複開啟
  overlay.style.position = 'fixed'; // 設定固定定位覆蓋整個畫面
  overlay.style.inset = '0'; // 四邊貼齊視窗邊緣
  overlay.style.zIndex = '200'; // 確保顯示於最上層
  overlay.style.background = 'rgba(15, 23, 42, 0.45)'; // 設定柔和深色半透明遮罩
  overlay.style.backdropFilter = 'blur(4px)'; // 加上背景毛玻璃模糊效果
  overlay.style.display = 'flex'; // 使用彈性盒置中卡片
  overlay.style.alignItems = 'center'; // 垂直置中
  overlay.style.justifyContent = 'center'; // 水平置中
  overlay.style.fontFamily = 'sans-serif'; // 設定簡潔字體

  const card = document.createElement('div'); // 建立設定視窗主卡片容器
  card.style.background = '#ffffff'; // 設定純白色卡片底色
  card.style.padding = '24px 28px'; // 設定卡片內距
  card.style.borderRadius = '18px'; // 設定圓潤邊角
  card.style.width = '320px'; // 設定固定寬度
  card.style.boxShadow = '0 16px 40px rgba(0, 0, 0, 0.25)'; // 加上立體陰影
  card.style.color = '#1e293b'; // 設定深灰藍文字顏色

  const title = document.createElement('h2'); // 建立視窗標題
  title.textContent = isInitial ? '建立你的冒險角色' : '修改角色設定'; // 依據時機顯示對應標題
  title.style.margin = '0 0 16px 0'; // 設定標題下邊距
  title.style.fontSize = '20px'; // 設定標題字體大小
  title.style.textAlign = 'center'; // 標題置中對齊
  card.appendChild(title); // 將標題加入卡片

  const nameLabel = document.createElement('label'); // 建立玩家暱稱標籤
  nameLabel.textContent = '玩家暱稱'; // 設定標籤文字
  nameLabel.style.display = 'block'; // 設為區塊元素換行
  nameLabel.style.fontSize = '13px'; // 設定字體大小
  nameLabel.style.fontWeight = 'bold'; // 設定粗體
  nameLabel.style.marginBottom = '6px'; // 設定下邊距
  card.appendChild(nameLabel); // 加入卡片

  const nameInput = document.createElement('input'); // 建立玩家暱稱輸入框
  nameInput.type = 'text'; // 設定為文字輸入框
  nameInput.value = playerConfig.nickname; // 帶入目前的玩家暱稱
  nameInput.maxLength = 12; // 限制最多 12 個字元
  nameInput.style.width = '100%'; // 寬度填滿卡片
  nameInput.style.boxSizing = 'border-box'; // 包含內距計算寬度
  nameInput.style.padding = '8px 10px'; // 設定輸入框內距
  nameInput.style.borderRadius = '8px'; // 設定圓角
  nameInput.style.border = '1px solid #cbd5e1'; // 設定淺灰邊框
  nameInput.style.marginBottom = '14px'; // 設定下邊距
  card.appendChild(nameInput); // 加入卡片

  const colorRow = document.createElement('div'); // 建立顏色選擇水平容器
  colorRow.style.display = 'flex'; // 使用彈性盒並排顯示
  colorRow.style.justifyContent = 'space-between'; // 左右均分對齊
  colorRow.style.gap = '12px'; // 設定間距
  colorRow.style.marginBottom = '14px'; // 設定下邊距

  const shirtBox = document.createElement('div'); // 建立上衣顏色區塊
  shirtBox.style.flex = '1'; // 均分寬度
  const shirtLabel = document.createElement('div'); // 上衣顏色文字標籤
  shirtLabel.textContent = '上衣顏色'; // 設定文字
  shirtLabel.style.fontSize = '13px'; // 設定字體大小
  shirtLabel.style.fontWeight = 'bold'; // 設定粗體
  shirtLabel.style.marginBottom = '4px'; // 設定間距
  const shirtInput = document.createElement('input'); // 上衣顏色選擇器
  shirtInput.type = 'color'; // 設定為調色盤輸入
  shirtInput.value = playerConfig.shirtColor; // 帶入目前的上衣顏色
  shirtInput.style.width = '100%'; // 寬度填滿
  shirtInput.style.height = '36px'; // 設定高度
  shirtInput.style.border = 'none'; // 移除邊框
  shirtInput.style.cursor = 'pointer'; // 顯示手指指標
  shirtBox.appendChild(shirtLabel); // 加入標籤
  shirtBox.appendChild(shirtInput); // 加入選色器
  colorRow.appendChild(shirtBox); // 加入顏色列

  const hairBox = document.createElement('div'); // 建立頭髮顏色區塊
  hairBox.style.flex = '1'; // 均分寬度
  const hairLabel = document.createElement('div'); // 頭髮顏色文字標籤
  hairLabel.textContent = '頭髮顏色'; // 設定文字
  hairLabel.style.fontSize = '13px'; // 設定字體大小
  hairLabel.style.fontWeight = 'bold'; // 設定粗體
  hairLabel.style.marginBottom = '4px'; // 設定間距
  const hairInput = document.createElement('input'); // 頭髮顏色選擇器
  hairInput.type = 'color'; // 設定為調色盤輸入
  hairInput.value = playerConfig.hairColor; // 帶入目前的頭髮顏色
  hairInput.style.width = '100%'; // 寬度填滿
  hairInput.style.height = '36px'; // 設定高度
  hairInput.style.border = 'none'; // 移除邊框
  hairInput.style.cursor = 'pointer'; // 顯示手指指標
  hairBox.appendChild(hairLabel); // 加入標籤
  hairBox.appendChild(hairInput); // 加入選色器
  colorRow.appendChild(hairBox); // 加入顏色列
  card.appendChild(colorRow); // 將顏色列加入卡片

  const packLabel = document.createElement('label'); // 建立是否背背包勾選標籤
  packLabel.style.display = 'flex'; // 水平對齊核取方塊與文字
  packLabel.style.alignItems = 'center'; // 垂直置中
  packLabel.style.gap = '8px'; // 設定間距
  packLabel.style.fontSize = '14px'; // 設定字體大小
  packLabel.style.marginBottom = '10px'; // 設定下邊距
  packLabel.style.cursor = 'pointer'; // 顯示指標
  const packCheck = document.createElement('input'); // 建立背包核取方塊
  packCheck.type = 'checkbox'; // 設定為核取方塊
  packCheck.checked = playerConfig.hasBackpack; // 帶入目前是否背背包狀態
  packLabel.appendChild(packCheck); // 加入核取方塊
  packLabel.appendChild(document.createTextNode('背著旅行背包')); // 加入說明文字
  card.appendChild(packLabel); // 加入卡片

  const petLabel = document.createElement('label'); // 建立是否帶著寵物勾選標籤
  petLabel.style.display = 'flex'; // 水平對齊核取方塊與文字
  petLabel.style.alignItems = 'center'; // 垂直置中
  petLabel.style.gap = '8px'; // 設定間距
  petLabel.style.fontSize = '14px'; // 設定字體大小
  petLabel.style.marginBottom = '18px'; // 設定下邊距
  petLabel.style.cursor = 'pointer'; // 顯示指標
  const petCheck = document.createElement('input'); // 建立寵物核取方塊
  petCheck.type = 'checkbox'; // 設定為核取方塊
  petCheck.checked = playerConfig.hasPet; // 帶入目前是否帶著寵物狀態
  petLabel.appendChild(petCheck); // 加入核取方塊
  petLabel.appendChild(document.createTextNode('帶著可愛小狗寵物')); // 加入說明文字
  card.appendChild(petLabel); // 加入卡片

  const btnRow = document.createElement('div'); // 建立按鈕水平容器
  btnRow.style.display = 'flex'; // 使用彈性盒排列
  btnRow.style.gap = '10px'; // 設定按鈕間距

  if (!isInitial) { // 若為後續修改模式，提供「取消」按鈕關閉視窗
    const cancelBtn = document.createElement('button'); // 建立取消按鈕
    cancelBtn.textContent = '取消'; // 設定按鈕文字
    cancelBtn.style.flex = '1'; // 均分寬度
    cancelBtn.style.padding = '10px'; // 設定內距
    cancelBtn.style.border = 'none'; // 移除邊框
    cancelBtn.style.borderRadius = '10px'; // 設定圓角
    cancelBtn.style.background = '#e2e8f0'; // 設定淺灰背景
    cancelBtn.style.color = '#334155'; // 設定深灰文字
    cancelBtn.style.fontSize = '15px'; // 設定字體大小
    cancelBtn.style.fontWeight = 'bold'; // 設定粗體
    cancelBtn.style.cursor = 'pointer'; // 顯示指標
    cancelBtn.addEventListener('click', () => { // 點擊取消直接關閉視窗
      isModalOpen = false; // 恢復場景互動
      overlay.remove(); // 移除設定視窗
    }); // 結束取消監聽
    btnRow.appendChild(cancelBtn); // 加入按鈕列
  } // 結束取消按鈕判斷

  const startBtn = document.createElement('button'); // 建立確認／開始按鈕
  startBtn.textContent = isInitial ? '開始冒險' : '套用修改'; // 依據模式顯示對應文字
  startBtn.style.flex = '1.5'; // 讓確認按鈕較寬
  startBtn.style.padding = '10px'; // 設定按鈕內距
  startBtn.style.border = 'none'; // 移除邊框
  startBtn.style.borderRadius = '10px'; // 設定圓角
  startBtn.style.background = '#3b82f6'; // 設定亮藍色背景
  startBtn.style.color = '#ffffff'; // 設定白色文字
  startBtn.style.fontSize = '15px'; // 設定字體大小
  startBtn.style.fontWeight = 'bold'; // 設定粗體
  startBtn.style.cursor = 'pointer'; // 顯示手指指標

  startBtn.addEventListener('click', () => { // 監聽確認按鈕點擊事件
    playerConfig = { // 更新全域玩家設定紀錄
      nickname: nameInput.value.trim() || '冒險者', // 記錄新暱稱
      shirtColor: shirtInput.value, // 記錄新上衣顏色
      hairColor: hairInput.value, // 記錄新頭髮顏色
      hasBackpack: packCheck.checked, // 記錄是否背背包
      hasPet: petCheck.checked // 記錄是否帶著寵物
    }; // 結束設定更新

    createPlayerCharacter(scene, { // 呼叫 scene.js 重建或更新玩家角色
      nickname: playerConfig.nickname, // 傳入玩家輸入的暱稱
      shirtColor: parseInt(playerConfig.shirtColor.replace('#', ''), 16), // 轉換上衣顏色為十六進位數值
      hairColor: parseInt(playerConfig.hairColor.replace('#', ''), 16), // 轉換頭髮顏色為十六進位數值
      hasBackpack: playerConfig.hasBackpack, // 傳入是否背背包
      hasPet: playerConfig.hasPet, // 傳入是否帶著寵物
      keepPos: (!isInitial && playerMesh) ? playerMesh.position : null, // 修改時保留玩家目前所在位置
      keepRotY: (!isInitial && playerMesh) ? playerMesh.rotation.y : undefined // 修改時保留玩家朝向角度
    }); // 結束參數傳遞
    emitPlayerJoin(); // 角色建立或修改完成後立即送出 join 同步至多人伺服器
    isModalOpen = false; // 標記設定視窗已關閉
    overlay.remove(); // 從網頁移除設定視窗
  }); // 結束點擊事件監聽

  btnRow.appendChild(startBtn); // 將確認按鈕加入按鈕列
  card.appendChild(btnRow); // 將按鈕列加入卡片
  overlay.appendChild(card); // 將卡片加入遮罩層
  overlay.addEventListener('mousedown', (e) => e.stopPropagation()); // 防止點擊視窗穿透到 3D 場景
  overlay.addEventListener('wheel', (e) => e.stopPropagation()); // 防止滾輪穿透到 3D 場景
  document.body.appendChild(overlay); // 將設定視窗顯示於畫面上
} // 結束 openPlayerSetupModal 函式

// 放大畫面函式：減少 viewSize 讓攝影機更靠近場景
function zoomIn(step = 5) { // 定義 zoomIn 放大函式
  viewSize = constrain(viewSize - step, MIN_VIEW_SIZE, MAX_VIEW_SIZE); // 減少 viewSize 並限制不低於最小值
  syncZoomSlider(); // 同步更新右上方滑軌位置
} // 結束 zoomIn 函式

// 縮小畫面函式：增加 viewSize 讓攝影機更遠離場景
function zoomOut(step = 5) { // 定義 zoomOut 縮小函式
  viewSize = constrain(viewSize + step, MIN_VIEW_SIZE, MAX_VIEW_SIZE); // 增加 viewSize 並限制不超過最大值
  syncZoomSlider(); // 同步更新右上方滑軌位置
} // 結束 zoomOut 函式

// 同步 viewSize 數值至螢幕右上方滑軌的函式
function syncZoomSlider() { // 定義滑軌同步函式
  if (!zoomSlider) return; // 若滑軌尚未建立則直接返回
  const sliderVal = map(viewSize, MAX_VIEW_SIZE, MIN_VIEW_SIZE, 0, 100, true); // 將 viewSize 反向映射為 0（-縮小）到 100（＋放大）
  zoomSlider.value = Math.round(sliderVal); // 更新滑軌目前的顯示位置
} // 結束 syncZoomSlider 函式

// 在螢幕右上方建立縮放滑軌介面（往左滑「-縮小」、往右滑「＋放大」）
function createZoomSliderUI() { // 定義建立縮放滑軌介面的函式
  const panel = document.createElement('div'); // 建立右上方懸浮控制面板容器
  panel.style.position = 'fixed'; // 設定固定定位於螢幕右上方
  panel.style.top = '18px'; // 距離螢幕上緣 18 像素
  panel.style.right = '18px'; // 距離螢幕右緣 18 像素
  panel.style.zIndex = '100'; // 確保顯示於 3D 畫布最上層
  panel.style.display = 'flex'; // 使用彈性盒水平排列按鈕與滑軌
  panel.style.alignItems = 'center'; // 垂直置中對齊各元件
  panel.style.gap = '10px'; // 設定元件間距為 10 像素
  panel.style.padding = '8px 14px'; // 設定內距讓外觀圓潤舒適
  panel.style.borderRadius = '999px'; // 設定膠囊型圓角外框
  panel.style.background = 'rgba(255, 255, 255, 0.88)'; // 設定半透明白色毛玻璃底色
  panel.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)'; // 加上柔和陰影提升立體感
  panel.style.fontFamily = 'sans-serif'; // 設定簡潔無襯線字體
  panel.style.userSelect = 'none'; // 防止拖曳滑軌時誤選文字

  const outBtn = document.createElement('button'); // 建立左側「-縮小」按鈕
  outBtn.textContent = '- 縮小'; // 設定按鈕顯示文字
  outBtn.style.border = 'none'; // 移除預設按鈕邊框
  outBtn.style.background = '#e2eef2'; // 設定柔和淺藍灰按鈕底色
  outBtn.style.color = '#2c3e50'; // 設定深灰藍文字顏色
  outBtn.style.padding = '4px 10px'; // 設定按鈕內距
  outBtn.style.borderRadius = '999px'; // 設定圓角外觀
  outBtn.style.cursor = 'pointer'; // 滑鼠移上時顯示手指指標
  outBtn.style.fontSize = '13px'; // 設定字體大小
  outBtn.style.fontWeight = 'bold'; // 設定粗體字
  outBtn.addEventListener('click', () => zoomOut(6)); // 點擊時呼叫 zoomOut() 縮小畫面

  zoomSlider = document.createElement('input'); // 建立中間的縮放範圍滑軌
  zoomSlider.type = 'range'; // 設定為滑軌輸入類型
  zoomSlider.min = '0'; // 設定最左側（-縮小）數值為 0
  zoomSlider.max = '100'; // 設定最右側（＋放大）數值為 100
  zoomSlider.style.width = '140px'; // 設定滑軌寬度為 140 像素
  zoomSlider.style.cursor = 'pointer'; // 設定滑鼠游標為指標
  zoomSlider.style.accentColor = '#3b82f6'; // 設定滑軌進度條為清爽藍色
  syncZoomSlider(); // 初始化滑軌位置對齊目前的 viewSize

  zoomSlider.addEventListener('input', () => { // 監聽滑軌拖曳或點擊改變數值事件
    const val = parseFloat(zoomSlider.value); // 取得目前滑軌數值 (0~100)
    viewSize = map(val, 0, 100, MAX_VIEW_SIZE, MIN_VIEW_SIZE, true); // 往右滑放大畫面，往左滑縮小畫面
  }); // 結束滑軌輸入監聽

  const inBtn = document.createElement('button'); // 建立右側「＋放大」按鈕
  inBtn.textContent = '＋ 放大'; // 設定按鈕顯示文字
  inBtn.style.border = 'none'; // 移除預設按鈕邊框
  inBtn.style.background = '#3b82f6'; // 設定亮藍色按鈕底色
  inBtn.style.color = '#ffffff'; // 設定白色文字
  inBtn.style.padding = '4px 10px'; // 設定按鈕內距
  inBtn.style.borderRadius = '999px'; // 設定圓角外觀
  inBtn.style.cursor = 'pointer'; // 滑鼠移上時顯示手指指標
  inBtn.style.fontSize = '13px'; // 設定字體大小
  inBtn.style.fontWeight = 'bold'; // 設定粗體字
  inBtn.addEventListener('click', () => zoomIn(6)); // 點擊時呼叫 zoomIn() 放大畫面

  panel.addEventListener('mousedown', (e) => { // 攔截面板上的滑鼠按下事件
    isInteractingWithUI = true; // 標記正在操作滑軌介面
    e.stopPropagation(); // 阻止事件傳遞到 3D 畫布
  }); // 結束 mousedown 監聽
  window.addEventListener('mouseup', () => { // 監聽全域滑鼠放開事件
    isInteractingWithUI = false; // 解除操作介面標記
  }); // 結束 mouseup 監聽
  panel.addEventListener('wheel', (e) => e.stopPropagation()); // 防止在面板上滾輪觸發重複縮放

  panel.appendChild(outBtn); // 將「- 縮小」按鈕加入面板
  panel.appendChild(zoomSlider); // 將縮放滑軌加入面板
  panel.appendChild(inBtn); // 將「＋ 放大」按鈕加入面板
  document.body.appendChild(panel); // 將整個右上方縮放控制面板加入網頁
} // 結束 createZoomSliderUI 函式

// 設定明亮均勻環境光與柔和陰影太陽光的函式
function setupLighting() { // 定義燈光設定函式
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.62); // 加入較明亮的白光環境光，讓陰影柔和不死黑
  scene.add(ambientLight); // 將環境光加入場景

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8ad2d8, 0.25); // 建立微弱半球光加強天空與水面的色彩融合
  hemiLight.position.set(0, 30, 0); // 設定半球光位置於場景正上方
  scene.add(hemiLight); // 將半球光加入場景

  const dirLight = new THREE.DirectionalLight(0xfff9eb, 0.55); // 建立柔和的平行太陽光產生立體明暗與陰影
  dirLight.position.set(28, 38, 18); // 設定太陽光從右上方斜射下來涵蓋 5 座平台
  dirLight.castShadow = true; // 開啟平行光的陰影投射功能
  dirLight.shadow.mapSize.width = 2048; // 設定陰影貼圖寬度解析度為 2048
  dirLight.shadow.mapSize.height = 2048; // 設定陰影貼圖高度解析度為 2048
  dirLight.shadow.camera.near = 5; // 設定陰影攝影機的最近裁剪距離
  dirLight.shadow.camera.far = 110; // 設定陰影攝影機的最遠裁剪距離
  dirLight.shadow.camera.left = -42; // 擴大陰影涵蓋範圍左邊界至地下城
  dirLight.shadow.camera.right = 42; // 擴大陰影涵蓋範圍右邊界至天空之城
  dirLight.shadow.camera.top = 34; // 設定陰影涵蓋範圍上邊界
  dirLight.shadow.camera.bottom = -34; // 設定陰影涵蓋範圍下邊界
  dirLight.shadow.bias = -0.0005; // 微調陰影偏移量避免表面陰影條紋
  dirLight.shadow.radius = 4; // 提高陰影模糊半徑讓陰影邊緣更加柔和
  scene.add(dirLight); // 將平行太陽光加入場景
} // 結束 setupLighting 函式

// 依據 viewSize、水平方位角與俯視角度更新透視攝影機位置的函式
function updateCameraPosition() { // 定義更新攝影機位置函式
  if (!camera || !targetPoint) return; // 若攝影機或目標點尚未初始化則直接返回
  const elevRad = radians(cameraElevation); // 使用 p5.js 的 radians 函式將俯視角度轉為弧度
  const horizontalDist = viewSize * cos(elevRad); // 計算攝影機在 XZ 水平面上的投影距離
  const camY = targetPoint.y + viewSize * sin(elevRad); // 計算攝影機在 Y 軸的高度
  const camX = targetPoint.x + horizontalDist * sin(cameraAzimuth); // 計算攝影機在 X 軸的座標
  const camZ = targetPoint.z + horizontalDist * cos(cameraAzimuth); // 計算攝影機在 Z 軸的座標

  camera.position.set(camX, camY, camZ); // 更新透視攝影機的 3D 座標
  camera.lookAt(targetPoint); // 讓攝影機始終朝向平滑跟隨中的目標點俯視
} // 結束 updateCameraPosition 函式

// p5.js 的每幀繪圖迴圈函式
function draw() { // 定義 p5.js draw 函式
  if (!renderer || !scene || !camera) return; // 若 Three.js 尚未完成初始化則跳過此幀繪製
  const now = millis(); // 取得目前經過的毫秒數
  const deltaTime = Math.min((now - lastTime) / 1000, 0.1); // 計算與上一幀的時間差（秒）並限制最大值
  const elapsedTime = now / 1000; // 計算總經過時間（秒）
  lastTime = now; // 更新上一幀時間戳記

  updateScene(deltaTime, elapsedTime); // 呼叫 scene.js 更新水面、玩家、寵物、NPC 與馬車動畫

  if (typeof playerMesh !== 'undefined' && playerMesh) { // 若玩家角色已存在，讓攝影機平滑跟隨角色移動
    const followPos = new THREE.Vector3(playerMesh.position.x, playerMesh.position.y + 0.6, playerMesh.position.z); // 計算注視玩家身體中心的目標點
    targetPoint.lerp(followPos, 1 - Math.exp(-5.5 * deltaTime)); // 使用指數平滑插值讓攝影機柔和跟隨
    if (socket && socket.connected && hasJoinedServer && now - lastMoveEmitTime >= 100) { // 每 0.1 秒傳送一次玩家目前位置給伺服器
      lastMoveEmitTime = now; // 更新上次傳送時間戳記
      socket.emit('move', { x: playerMesh.position.x, z: playerMesh.position.z, facing: playerMesh.rotation.y }); // 傳送 move 座標與面向角度
    } // 結束定時位置同步判斷
  } // 結束攝影機平滑跟隨判斷

  updateCameraPosition(); // 每幀同步更新透視攝影機位置
  renderer.render(scene, camera); // 使用 Three.js 渲染器繪製整個 3D 場景
  drawPlatformCapsuleLabels(); // 使用 p5.js 在 5 個平台上空繪製白色膠囊標籤
  updateSpeechBubblePosition(); // 每幀同步更新平台角色上方對話框的螢幕座標
} // 結束 draw 函式

// 使用 p5.js 在每個平台上空繪製白色膠囊標籤（天空之城、地下城、城堡、教堂、集市）
function drawPlatformCapsuleLabels() { // 定義繪製平台名稱膠囊標籤的函式
  clear(); // 每幀清除透明 2D p5 畫布避免殘影
  if (typeof stampStations === 'undefined' || !camera) return; // 若資料或攝影機尚未準備好則返回

  textSize(14); // 設定標籤文字大小
  textStyle(BOLD); // 設定粗體文字
  textAlign(CENTER, CENTER); // 文字水平與垂直置中
  rectMode(CENTER); // 矩形以中心點對齊繪製

  stampStations.forEach((st) => { // 逐一繪製 5 個平台的白色膠囊標籤
    const worldPos = new THREE.Vector3(st.labelX, st.labelY, st.labelZ); // 取得平台上空 3D 錨點座標
    const proj = worldPos.project(camera); // 將 3D 座標投影至螢幕標準化座標 (-1 ~ +1)
    if (proj.z >= 1) { // 若標籤位於攝影機後方則不繪製
      st.screenBox = null; // 清除點擊範圍
      return; // 跳過此標籤
    } // 結束攝影機後方檢查

    const sx = (proj.x * 0.5 + 0.5) * width; // 轉換為 p5 畫布 X 像素座標
    const sy = (-proj.y * 0.5 + 0.5) * height; // 轉換為 p5 畫布 Y 像素座標
    const labelText = st.stamped ? `✓ ${st.name}` : st.name; // 已蓋章時在名稱旁加上勾勾記號
    const padX = 28; // 設定膠囊左右內距總和
    const capW = Math.max(76, textWidth(labelText) + padX); // 計算膠囊寬度
    const capH = 30; // 設定膠囊高度

    fill(0, 0, 0, 35); // 繪製柔和膠囊陰影增加立體感
    noStroke(); // 陰影無框線
    rect(sx, sy + 3, capW, capH, capH * 0.5); // 繪製膠囊底層陰影

    fill(255, 255, 255, 248); // 設定純白色膠囊底色
    stroke(st.stamped ? '#16a34a' : '#cbd5e1'); // 已蓋章顯示綠色外框，未蓋章顯示淺灰外框
    strokeWeight(2); // 設定框線粗細
    rect(sx, sy, capW, capH, capH * 0.5); // 使用 p5.js 繪製白色膠囊標籤

    noStroke(); // 文字不加外框
    fill(st.stamped ? '#15803d' : '#1e293b'); // 已蓋章顯示深綠文字，未蓋章顯示深灰藍文字
    text(labelText, sx, sy + 1); // 繪製平台名稱文字

    st.screenBox = { x: sx - capW * 0.5, y: sy - capH * 0.5, w: capW, h: capH }; // 記錄螢幕點擊範圍供 mouseReleased 偵測
  }); // 結束 5 個平台標籤繪製迴圈
} // 結束 drawPlatformCapsuleLabels 函式

// p5.js 滑鼠滾輪事件：滾動滾輪改變 viewSize 進行縮放並同步滑軌
function mouseWheel(event) { // 定義 p5.js mouseWheel 函式
  if (isModalOpen) return false; // 若設定視窗開啟中則不縮放
  if (event.delta < 0) { // 若滾輪向上滾動
    zoomIn(Math.abs(event.delta) * 0.04); // 呼叫 zoomIn 放大畫面
  } else { // 若滾輪向下滾動
    zoomOut(Math.abs(event.delta) * 0.04); // 呼叫 zoomOut 縮小畫面
  } // 結束滾輪方向判斷
  return false; // 回傳 false 防止網頁跟著上下捲動
} // 結束 mouseWheel 函式

// p5.js 滑鼠按下事件：記錄按下位置以便區分點擊移動與拖曳旋轉
function mousePressed() { // 定義 p5.js mousePressed 函式
  pressPos.x = mouseX; // 記錄按下時的滑鼠 X 座標
  pressPos.y = mouseY; // 記錄按下時的滑鼠 Y 座標
} // 結束 mousePressed 函式

// p5.js 滑鼠放開事件：若為單純點擊畫面（未拖曳），則讓玩家角色移動到點擊的平台或石橋位置
function mouseReleased() { // 定義 p5.js mouseReleased 函式
  if (isModalOpen || isInteractingWithUI || !camera || !raycaster) return; // 若在操作介面或視窗中則忽略
  if (mouseButton !== LEFT) return; // 僅處理滑鼠左鍵點擊
  const moveDist = dist(pressPos.x, pressPos.y, mouseX, mouseY); // 計算按下到放開的滑鼠移動距離
  if (moveDist < 6) { // 若移動距離小於 6 像素視為點擊而非拖曳旋轉攝影機
    if (typeof stampStations !== 'undefined') { // 先檢查是否點擊到平台上空的白色膠囊標籤
      for (let i = 0; i < stampStations.length; i++) { // 逐一比對 5 個膠囊標籤範圍
        const box = stampStations[i].screenBox; // 取得該標籤螢幕範圍
        if (box && mouseX >= box.x && mouseX <= box.x + box.w && mouseY >= box.y && mouseY <= box.y + box.h) { // 若滑鼠座標落於膠囊內
          navigatePlayerToStation(stampStations[i].id); // 讓玩家角色自動走往該平台角色身旁
          return; // 結束事件不再進行地面射線點擊
        } // 結束範圍命中判斷
      } // 結束膠囊標籤迴圈
    } // 結束集章點存在判斷

    const ndc = new THREE.Vector2( // 將螢幕像素座標轉換為 Three.js 標準化設備座標 (-1 ~ +1)
      (mouseX / windowWidth) * 2 - 1, // 標準化 X 座標
      -(mouseY / windowHeight) * 2 + 1 // 標準化 Y 座標
    ); // 結束座標轉換
    raycaster.setFromCamera(ndc, camera); // 從攝影機發射射線經過點擊位置
    const hits = raycaster.intersectObjects(walkableMeshes, false); // 偵測射線是否擊中平台或石橋地面
    if (hits.length > 0) { // 若有擊中可行走的平台或橋面
      setPlayerDestination(hits[0].point); // 設定玩家角色移動到該點擊位置
    } // 結束擊中判斷
  } // 結束點擊距離判斷
} // 結束 mouseReleased 函式

// p5.js 滑鼠拖曳事件：唯有按住滑鼠左鍵並移動鼠標時，攝影機才跟著鼠標方向旋轉與調整俯視角度
function mouseDragged() { // 定義 p5.js mouseDragged 函式
  if (isModalOpen || isInteractingWithUI) return; // 若正在操作設定視窗或縮放滑軌，則不旋轉攝影機
  if (mouseButton === LEFT) { // 判斷是否按住滑鼠左鍵
    cameraAzimuth -= (mouseX - pmouseX) * 0.008; // 依據鼠標水平移動方向旋轉攝影機水平方位角
    cameraElevation = constrain(cameraElevation + (mouseY - pmouseY) * 0.12, 15, 50); // 依據鼠標垂直移動方向調整俯視角度，並限制在 15 度到 50 度之間
  } // 結束左鍵判斷
} // 結束 mouseDragged 函式

// p5.js 視窗大小改變事件：自動調整畫布與攝影機長寬比
function windowResized() { // 定義 p5.js windowResized 函式
  resizeCanvas(windowWidth, windowHeight); // 同步調整 2D p5.js 疊加畫布尺寸
  if (!camera || !renderer) return; // 若攝影機或渲染器尚未初始化則直接返回
  camera.aspect = windowWidth / windowHeight; // 更新攝影機的畫面長寬比
  camera.updateProjectionMatrix(); // 重新計算攝影機投影矩陣
  renderer.setSize(windowWidth, windowHeight); // 重新設定 WebGL 渲染器尺寸以填滿視窗
} // 結束 windowResized 函式