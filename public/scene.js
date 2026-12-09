// 宣告全域陣列用來存放所有需要執行動畫的行人與騎腳踏車路人
const movers = []; // 儲存所有移動中物件（行人與騎士）的陣列
// 宣告全域陣列用來存放水面上漂浮的白色水波紋線條
const waterStreaks = []; // 儲存水面白色細線條紋的陣列
// 宣告全域變數用來記錄水面網格
let waterMesh = null; // 水面 3D 網格物件參考
// 宣告全域變數用來記錄城堡前持續揮手的公主角色
let wavingPrincess = null; // 城堡前揮手公主 3D 群組參考
// 宣告全域變數用來記錄橘色平台持續揮手的神父角色
let wavingPriest = null; // 橘色平台揮手神父 3D 群組參考
// 宣告全域變數用來記錄綠色平台持續揮手的小男孩角色
let wavingBoy = null; // 綠色平台揮手小男孩 3D 群組參考
// 宣告全域變數用來記錄藍色平台持續揮手的天使角色
let wavingAngel = null; // 藍色平台揮手天使 3D 群組參考
// 宣告全域變數用來記錄灰色平台持續揮手的打鐵人角色
let wavingBlacksmith = null; // 灰色平台揮手打鐵人 3D 群組參考
// 宣告全域陣列用來存放可點擊行走的平台與橋面網格
const walkableMeshes = []; // 儲存平台與石橋地面網格供滑鼠射線偵測
// 宣告全域陣列用來存放樹木與建築等碰撞障礙物
const obstacles = []; // 儲存所有障礙物（圓形或矩形）供玩家沿邊滑動碰撞
// 宣告玩家角色、寵物與點擊目標點相關全域變數
let playerMesh = null; // 玩家 3D 角色群組
let playerPet = null; // 玩家隨行寵物 3D 群組
let playerTarget = null; // 玩家點擊移動的目標 3D 座標
let playerPhase = 0; // 玩家行走擺動動畫相位
let playerTargetMarker = null; // 地面點擊目標提示圓環
// 宣告 5 個集章點資料陣列與跨平台路徑點佇列
const stampStations = []; // 儲存 5 座平台的集章點資訊、標籤座標與蓋章狀態
let playerWaypoints = []; // 儲存跨平台行走時的中繼路徑點佇列
const remotePlayers = new Map(); // 儲存所有其他連線玩家的 3D 角色群組與平滑插值狀態
const REMOTE_CHAR_COLORS = [0x3d9970, 0xe06c75, 0x3b82f6, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x14b8a6, 0xf97316]; // 定義遠端玩家角色服裝配色表
// 宣告天空之城漂浮建築群組與空中白雲陣列
let floatingSkyCity = null; // 天空之城上空漂浮神殿群組
const floatingClouds = []; // 儲存空中漂浮白雲的陣列

// 建立黃黑斜條紋貼圖的函式，用於方形平台的側面
function createHazardStripeTexture() { // 定義建立黃黑斜條紋 Canvas 貼圖的函式
  const canvas = document.createElement('canvas'); // 建立一個離屏的 HTML5 Canvas 元素
  canvas.width = 256; // 設定貼圖寬度為 256 像素
  canvas.height = 64; // 設定貼圖高度為 64 像素以配合較薄的平台側面
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#e8c44c'; // 設定背景底色為柔和的暖黃色
  ctx.fillRect(0, 0, canvas.width, canvas.height); // 將整張畫布填滿暖黃色

  ctx.fillStyle = '#33363a'; // 設定斜條紋顏色為柔和深炭黑色
  const stripeWidth = 20; // 設定每一條斜條紋的寬度為 20 像素
  for (let i = -canvas.height; i < canvas.width * 2; i += stripeWidth * 2) { // 使用迴圈繪製等距斜條紋
    ctx.beginPath(); // 開始繪製新路徑
    ctx.moveTo(i, 0); // 移動到條紋起點上緣
    ctx.lineTo(i + stripeWidth, 0); // 畫線到條紋上緣右側
    ctx.lineTo(i + stripeWidth - canvas.height, canvas.height); // 斜向畫線到下緣右側
    ctx.lineTo(i - canvas.height, canvas.height); // 畫線到下緣左側
    ctx.closePath(); // 封閉多邊形路徑
    ctx.fill(); // 將深黑色斜條紋填滿
  } // 結束斜條紋繪製迴圈

  const texture = new THREE.CanvasTexture(canvas); // 將 Canvas 轉換成 Three.js 貼圖物件
  texture.wrapS = THREE.RepeatWrapping; // 設定水平方向貼圖重複平鋪
  texture.wrapT = THREE.RepeatWrapping; // 設定垂直方向貼圖重複平鋪
  texture.repeat.set(6, 1); // 設定水平重複 6 次讓平台側邊斜紋細緻均勻
  return texture; // 回傳製作完成的黃黑斜條紋貼圖
} // 結束 createHazardStripeTexture 函式

// 建立帶有細緻點狀地貌貼圖的平台頂面，呈現粉彩插畫質感
function createPlatformTopTexture(baseColor, dotColor) { // 定義建立平台頂面貼圖的函式
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas
  canvas.width = 256; // 設定貼圖寬度為 256 像素
  canvas.height = 256; // 設定貼圖高度為 256 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = baseColor; // 設定平台頂面的粉彩底色
  ctx.fillRect(0, 0, canvas.width, canvas.height); // 填滿底色

  ctx.fillStyle = dotColor; // 設定點綴小點或草叢紋理的顏色
  for (let i = 0; i < 90; i++) { // 隨機繪製 90 個細小裝飾點增加地面層次
    const rx = Math.random() * canvas.width; // 計算隨機 X 座標
    const ry = Math.random() * canvas.height; // 計算隨機 Y 座標
    const rw = 2 + Math.random() * 4; // 計算小點的隨機寬度
    const rh = 2 + Math.random() * 2; // 計算小點的隨機高度
    ctx.fillRect(rx, ry, rw, rh); // 繪製柔和的矩形小點
  } // 結束裝飾點迴圈

  const texture = new THREE.CanvasTexture(canvas); // 轉換為 Three.js 貼圖
  return texture; // 回傳平台頂面貼圖
} // 結束 createPlatformTopTexture 函式

// 建立並組裝整個 3D 場景的函式
function buildScene(scene) { // 定義建構 3D 場景的主函式
  const waterGeometry = new THREE.PlaneGeometry(220, 220); // 建立寬廣的平面幾何體作為水面
  const waterMaterial = new THREE.MeshLambertMaterial({ // 使用無反光粉彩質感的 Lambert 材質
    color: 0x8ad2d8 // 設定水面為淡青藍色
  }); // 結束水面材質設定
  waterMesh = new THREE.Mesh(waterGeometry, waterMaterial); // 結合幾何體與材質建立水面
  waterMesh.rotation.x = -Math.PI / 2; // 將平面旋轉 90 度使其水平躺平於 XZ 平面
  waterMesh.position.y = 0; // 設定水面高度位於 Y 軸 0
  waterMesh.receiveShadow = true; // 讓水面可以接收平台與橋樑的柔和陰影
  scene.add(waterMesh); // 將水面加入場景中

  const streakGeo = new THREE.BoxGeometry(1.1, 0.02, 0.07); // 建立細長的白色水波紋幾何體
  const streakMat = new THREE.MeshBasicMaterial({ // 使用不受陰影影響的純白材質
    color: 0xe6f9fb, // 設定為柔和亮白色
    transparent: true, // 開啟透明
    opacity: 0.75 // 設定半透明呈現水面反光細紋
  }); // 結束水波紋材質設定
  for (let i = 0; i < 36; i++) { // 在水面上隨機灑落 36 條白色水波紋線條
    const streak = new THREE.Mesh(streakGeo, streakMat); // 建立水波紋網格
    const sx = (Math.random() - 0.5) * 75; // 設定隨機 X 座標
    const sz = (Math.random() - 0.5) * 75; // 設定隨機 Z 座標
    streak.position.set(sx, 0.02, sz); // 放置於水面上方極微小的高度
    streak.rotation.y = Math.PI * 0.25; // 斜向 45 度排列
    scene.add(streak); // 將水波紋加入場景
    waterStreaks.push({ mesh: streak, baseX: sx, speed: 0.3 + Math.random() * 0.4 }); // 記錄水波紋資料以製作緩慢流動動畫
  } // 結束水波紋建立迴圈

  const stripeTexture = createHazardStripeTexture(); // 取得黃黑斜條紋貼圖
  const platformSideMaterial = new THREE.MeshLambertMaterial({ // 建立平台側面的粉彩啞光材質
    map: stripeTexture // 套用黃黑斜條紋貼圖
  }); // 結束平台側面材質設定
  const platformBottomMaterial = new THREE.MeshLambertMaterial({ // 建立平台底部的材質
    color: 0x455a64 // 設定底部為深灰藍色
  }); // 結束平台底部材質設定

  const platformConfigs = [ // 定義 5 塊方形平台的座標與粉彩地面配色
    { x: -9, z: -9, base: '#8bc06a', dot: '#73a854' }, // 第 1 塊平台：春意草地綠
    { x: 9, z: -9, base: '#f7cad2', dot: '#e5a8b4' }, // 第 2 塊平台：櫻花柔和粉
    { x: 9, z: 9, base: '#ebaa5b', dot: '#d48f42' }, // 第 3 塊平台：秋意楓紅橘黃
    { x: -9, z: 9, base: '#9ca3af', dot: '#78808c' }, // 第 4 塊平台：灰色地下城石板地面
    { x: 27, z: -9, base: '#7ec8e3', dot: '#5ab2d4' } // 第 5 塊平台：藍色天空之城水面雲石地面
  ]; // 結束平台設定陣列

  platformConfigs.forEach((cfg) => { // 逐一建立 3 塊浮在水面上的方形平台
    const topTexture = createPlatformTopTexture(cfg.base, cfg.dot); // 為每塊平台生成對應顏色的點綴貼圖
    const topMaterial = new THREE.MeshLambertMaterial({ map: topTexture }); // 建立平台頂面材質
    const materials = [ // 依照 BoxGeometry 六個面的順序組合材質
      platformSideMaterial, // 右側面 (+X) 黃黑斜條紋
      platformSideMaterial, // 左側面 (-X) 黃黑斜條紋
      topMaterial, // 頂面 (+Y) 粉彩點綴地面
      platformBottomMaterial, // 底面 (-Y) 深灰藍底
      platformSideMaterial, // 前側面 (+Z) 黃黑斜條紋
      platformSideMaterial // 後側面 (-Z) 黃黑斜條紋
    ]; // 結束材質陣列

    const platformGeo = new THREE.BoxGeometry(12, 0.9, 12); // 建立較輕薄俐落的方形平台
    const platformMesh = new THREE.Mesh(platformGeo, materials); // 結合幾何體與六面材質
    platformMesh.position.set(cfg.x, 0.3, cfg.z); // 設定平台位置（頂面高度在 y = 0.75）
    platformMesh.castShadow = true; // 讓平台投射柔和陰影到水面上
    platformMesh.receiveShadow = true; // 讓平台頂面接收上方物件的柔和陰影
    scene.add(platformMesh); // 將平台加入場景
    walkableMeshes.push(platformMesh); // 將平台加入可點擊行走網格清單
  }); // 結束平台建立迴圈

  const deckY = 0.77; // 定義橋面與平台頂面齊平的 Y 軸高度
  createBridge(scene, new THREE.Vector3(-3.2, deckY, -9), new THREE.Vector3(3.2, deckY, -9)); // 建立連接平台 1 與平台 2 的石橋
  createBridge(scene, new THREE.Vector3(9, deckY, -3.2), new THREE.Vector3(9, deckY, 3.2)); // 建立連接平台 2 與平台 3 的石橋
  createBridge(scene, new THREE.Vector3(-3.4, deckY, -3.4), new THREE.Vector3(3.4, deckY, 3.4)); // 建立斜向連接平台 1 與平台 3 的石橋
  createBridge(scene, new THREE.Vector3(-9, deckY, -3.2), new THREE.Vector3(-9, deckY, 3.2)); // 建立連接綠色平台與灰色地下城的石橋
  createBridge(scene, new THREE.Vector3(-3.2, deckY, 9), new THREE.Vector3(3.2, deckY, 9)); // 建立連接灰色地下城與橘色平台的石橋
  createBridge(scene, new THREE.Vector3(14.8, deckY, -9), new THREE.Vector3(21.2, deckY, -9)); // 建立連接粉色平台與藍色天空之城的石橋

  createDungeonPlatform(scene, -9, 0.75, 9); // 在第 4 塊灰色平台建立附圖風格的石砌地下城
  createBlacksmith(scene, -9.0, 0.75, 9.2, Math.PI * 0.2); // 在灰色地下城地面加入體型大 0.5 倍的揮手打鐵人
  createSkyCityPlatform(scene, 27, 0.75, -9); // 在第 5 塊藍色平台建立附圖風格的天空之城
  createAngel(scene, 26.2, 0.75, -8.5, Math.PI * 0.15); // 在藍色天空之城地面加入白金長裙揮手天使

  createEuropeanBuilding(scene, -10.8, 0.75, -11.5, Math.PI * 0.08); // 在綠色平台後方建立歐式木衍架尖塔建築
  createBoy(scene, -7.2, 0.75, -6.8, Math.PI * 0.15); // 在綠色平台開闊處加入不會移動但會一直揮手的小男孩

  createStylizedTree(scene, -13.8, 0.75, -13.6, 'green', 'stackedTall', 1.15); // 建築左後方：較高的綠色多球體堆疊樹
  createStylizedTree(scene, -14.0, 0.75, -10.2, 'green', 'stacked', 0.82); // 建築左側：中矮綠色球體堆疊樹
  createStylizedTree(scene, -13.4, 0.75, -5.6, 'green', 'stackedTall', 0.96); // 平台 1 左前側：中等高度綠色多球體堆疊樹
  createStylizedTree(scene, -10.6, 0.75, -5.2, 'green', 'stacked', 0.7); // 平台 1 前側：較矮小的綠色球體堆疊樹
  createStylizedTree(scene, -6.4, 0.75, -13.6, 'green', 'stackedTall', 1.08); // 建築右後方：高挑綠色多球體堆疊樹
  createStylizedTree(scene, -5.2, 0.75, -11.8, 'green', 'stacked', 0.76); // 建築右側：矮圓綠色球體堆疊樹

  createEuropeanCastle(scene, 9.8, 0.75, -11.5, -Math.PI * 0.12); // 在粉色平台建立放大 2 倍的白金圓頂歐式城堡

  createStylizedTree(scene, 4.4, 0.75, -13.6, 'pink', 'spreading', 1.12, 1.32); // 城堡左後方：高大寬冠櫻花樹
  createStylizedTree(scene, 4.2, 0.75, -11.4, 'pink', 'twin', 0.88, 1.28); // 城堡左側近距：中矮寬冠櫻花樹
  createStylizedTree(scene, 5.0, 0.75, -5.4, 'pink', 'spreading', 0.74, 1.3); // 平台 2 左前側：較矮寬冠櫻花樹
  createStylizedTree(scene, 14.2, 0.75, -13.6, 'pink', 'spreading', 1.05, 1.32); // 城堡右後方：高大寬冠櫻花樹
  createStylizedTree(scene, 14.2, 0.75, -10.6, 'pink', 'twin', 0.85, 1.28); // 城堡右側近距：中等寬冠櫻花樹
  createStylizedTree(scene, 13.8, 0.75, -7.8, 'pink', 'spreading', 0.78, 1.32); // 城堡右前方近距：較矮寬冠櫻花樹
  createStylizedTree(scene, 13.8, 0.75, -5.4, 'pink', 'spreading', 0.98, 1.3); // 平台 2 右前角：寬冠櫻花樹
  createStylizedTree(scene, 11.6, 0.75, -4.8, 'pink', 'twin', 0.72, 1.28); // 平台 2 前側近距：矮胖寬冠櫻花樹

  createCathedral(scene, 8.2, 0.75, 12.2, Math.PI * 0.22); // 將三尖塔歐式教堂移至橘色平台左下角區域
  createBellArch(scene, 4.8, 0.75, 13.2, Math.PI * 0.22); // 將石砌拱門與吊鐘移至教堂左邊
  createPriest(scene, 6.8, 0.75, 7.2, Math.PI * 0.22); // 將橘色平台揮手神父移至開闊處，與教堂保持距離

  createStylizedTree(scene, 13.4, 0.75, 5.6, 'orange', 'spreading'); // 平台 3 右後方：橘紅寬展楓葉大樹
  createStylizedTree(scene, 4.8, 0.75, 8.8, 'orange', 'layered'); // 平台 3 左側：橘紅層疊楓樹
  createStylizedTree(scene, 13.2, 0.75, 12.8, 'orange', 'twin'); // 平台 3 右前角：橘紅雙主幹楓樹

  createPrincess(scene, 7.8, 0.75, -7.6, -Math.PI * 0.12); // 在粉色平台城堡前加入不會移動但會一直揮手的公主
  createBench(scene, 12.6, 0.75, 8.4, -Math.PI * 0.5, 0x4a2e1b); // 平台 3 右側放置深咖色長椅

  createStreetLight(scene, -5.2, 0.75, -6.5, -Math.PI / 4); // 在平台 1 橋口旁設置路燈
  createStreetLight(scene, 5.2, 0.75, -6.5, Math.PI / 4); // 在平台 2 橋口旁設置路燈
  createStreetLight(scene, 12.6, 0.75, 6.6, -Math.PI * 0.5); // 將橘色平台的路燈移動到長椅右邊

  const loopPath = [ // 定義貫穿 3 座平台與 3 座橋樑的循環路徑點
    new THREE.Vector3(-9, 0.75, -9), // 路徑點 1：平台 1 中心
    new THREE.Vector3(9, 0.75, -9), // 路徑點 2：平台 2 中心
    new THREE.Vector3(9, 0.75, 9) // 路徑點 3：平台 3 中心
  ]; // 結束循環路徑點陣列

  const reverseLoopPath = [ // 定義反向循環的路徑點
    new THREE.Vector3(9, 0.75, 9), // 路徑點 1：平台 3 中心
    new THREE.Vector3(9, 0.75, -9), // 路徑點 2：平台 2 中心
    new THREE.Vector3(-9, 0.75, -9) // 路徑點 3：平台 1 中心
  ]; // 結束反向路徑點陣列

  const shuttlePath1 = [ // 定義平台 1 與平台 2 之間的往返路徑
    new THREE.Vector3(-10, 0.75, -8.2), // 起點：平台 1 內側
    new THREE.Vector3(10, 0.75, -8.2) // 終點：平台 2 內側
  ]; // 結束往返路徑 1

  const shuttlePath2 = [ // 定義平台 2 與平台 3 之間的往返路徑
    new THREE.Vector3(8.2, 0.75, -10), // 起點：平台 2 內側
    new THREE.Vector3(8.2, 0.75, 10) // 終點：平台 3 內側
  ]; // 結束往返路徑 2

  createPedestrian(scene, loopPath, 2.2); // 建立第 1 位隨機配色公仔行人沿循環路徑行走
  createPedestrian(scene, shuttlePath1, 1.8); // 建立第 2 位隨機配色公仔行人往返於平台 1 與 2 之間
  createPedestrian(scene, shuttlePath2, 2.0); // 建立第 3 位隨機配色公仔行人往返於平台 2 與 3 之間

  createCarriage(scene, reverseLoopPath, 3.4); // 建立第 1 輛黑金雙馬馬車沿反向循環行駛
  createCarriage(scene, loopPath, 3.8); // 建立第 2 輛黑金雙馬馬車沿正向循環行駛

  initStampStations(); // 初始化地圖上 5 個平台的集章點與對應專屬角色
} // 結束 buildScene 函式

// 初始化 5 個平台集章點資料（名稱、上空標籤座標、專屬角色、停靠點與蓋章狀態）
function initStampStations() { // 定義初始化集章點函式
  stampStations.length = 0; // 清空舊有集章點陣列
  stampStations.push( // 加入 5 個平台集章點設定
    { // 第 1 個集章點：藍色天空之城與天使
      id: 'skyCity', // 平台識別代號
      platformKey: 'P5', // 對應導航節點代號
      name: '天空之城', // 顯示於白色膠囊標籤的平台名稱
      labelX: 27, labelY: 8.6, labelZ: -9, // 膠囊標籤在 3D 空間中的懸浮座標
      npcX: 26.2, npcZ: -8.5, // 天使的地面 XZ 座標
      walkX: 26.2, walkZ: -7.45, // 點擊標籤後玩家走過去的目標座標
      contactRadius: 1.35, // 觸發對話的碰觸半徑
      npcGroup: wavingAngel, // 綁定天使 3D 群組
      stamped: false, // 初始未蓋章
      cooldown: false, // 初始未處於離開冷卻中
      screenBox: null // 儲存每幀投影後的螢幕點擊矩形範圍
    }, // 結束天空之城設定
    { // 第 2 個集章點：灰色地下城與打鐵人
      id: 'dungeon', // 平台識別代號
      platformKey: 'P4', // 對應導航節點代號
      name: '地下城', // 顯示於白色膠囊標籤的平台名稱
      labelX: -9, labelY: 5.8, labelZ: 9, // 膠囊標籤在 3D 空間中的懸浮座標
      npcX: -9.0, npcZ: 9.2, // 打鐵人的地面 XZ 座標
      walkX: -9.0, walkZ: 7.9, // 點擊標籤後玩家走過去的目標座標
      contactRadius: 1.65, // 配合 1.5 倍體型的碰觸半徑
      npcGroup: wavingBlacksmith, // 綁定打鐵人 3D 群組
      stamped: false, // 初始未蓋章
      cooldown: false, // 初始未處於離開冷卻中
      screenBox: null // 儲存螢幕點擊矩形範圍
    }, // 結束地下城設定
    { // 第 3 個集章點：粉色城堡與公主
      id: 'castle', // 平台識別代號
      platformKey: 'P2', // 對應導航節點代號
      name: '城堡', // 顯示於白色膠囊標籤的平台名稱
      labelX: 9, labelY: 8.2, labelZ: -9, // 膠囊標籤在 3D 空間中的懸浮座標
      npcX: 7.8, npcZ: -7.6, // 公主的地面 XZ 座標
      walkX: 7.8, walkZ: -6.55, // 點擊標籤後玩家走過去的目標座標
      contactRadius: 1.35, // 觸發對話的碰觸半徑
      npcGroup: wavingPrincess, // 綁定公主 3D 群組
      stamped: false, // 初始未蓋章
      cooldown: false, // 初始未處於離開冷卻中
      screenBox: null // 儲存螢幕點擊矩形範圍
    }, // 結束城堡設定
    { // 第 4 個集章點：橘色教堂與神父
      id: 'cathedral', // 平台識別代號
      platformKey: 'P3', // 對應導航節點代號
      name: '教堂', // 顯示於白色膠囊標籤的平台名稱
      labelX: 9, labelY: 6.8, labelZ: 9, // 膠囊標籤在 3D 空間中的懸浮座標
      npcX: 6.8, npcZ: 7.2, // 神父的地面 XZ 座標
      walkX: 6.8, walkZ: 6.15, // 點擊標籤後玩家走過去的目標座標
      contactRadius: 1.35, // 觸發對話的碰觸半徑
      npcGroup: wavingPriest, // 綁定神父 3D 群組
      stamped: false, // 初始未蓋章
      cooldown: false, // 初始未處於離開冷卻中
      screenBox: null // 儲存螢幕點擊矩形範圍
    }, // 結束教堂設定
    { // 第 5 個集章點：綠色集市與小男孩
      id: 'market', // 平台識別代號
      platformKey: 'P1', // 對應導航節點代號
      name: '集市', // 顯示於白色膠囊標籤的平台名稱
      labelX: -9, labelY: 6.2, labelZ: -9, // 膠囊標籤在 3D 空間中的懸浮座標
      npcX: -7.2, npcZ: -6.8, // 小男孩的地面 XZ 座標
      walkX: -7.2, walkZ: -5.75, // 點擊標籤後玩家走過去的目標座標
      contactRadius: 1.35, // 觸發對話的碰觸半徑
      npcGroup: wavingBoy, // 綁定小男孩 3D 群組
      stamped: false, // 初始未蓋章
      cooldown: false, // 初始未處於離開冷卻中
      screenBox: null // 儲存螢幕點擊矩形範圍
    } // 結束集市設定
  ); // 結束集章點陣列推入
} // 結束 initStampStations 函式

// 依附圖歐式多拱石橋造型設計（石磚砌紋、微拱橋面、兩側石砌護牆、柱頭與水下拱墩）
function createBridge(scene, startPos, endPos) { // 定義建立多拱石橋的函式
  const bridgeGroup = new THREE.Group(); // 建立石橋群組
  const direction = new THREE.Vector3().subVectors(endPos, startPos); // 計算起點到終點的向量
  const length = direction.length(); // 取得石橋總長度
  const midPoint = new THREE.Vector3().addVectors(startPos, endPos).multiplyScalar(0.5); // 計算石橋中心點座標

  const stoneTex = createStoneWallTexture(); // 取得石磚砌紋貼圖
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0xc8bca3, map: stoneTex }); // 建立暖灰砂岩石磚主體材質
  const trimStoneMat = new THREE.MeshLambertMaterial({ color: 0xb3a58a, flatShading: true }); // 建立壓頂石板與石柱帽蓋材質
  const darkArchMat = new THREE.MeshLambertMaterial({ color: 0x6f6759 }); // 建立橋拱內側陰影深石材質

  const archHeight = 0.28; // 設定石橋中央微拱隆起的高度
  const segments = 10; // 將橋面與護牆分段以平滑呈現拱弧曲線
  const segLen = length / segments; // 計算每小段的長度

  for (let i = 0; i < segments; i++) { // 使用迴圈分段建立微拱石板橋面與兩側石護牆
    const t = (i + 0.5) / segments; // 計算該段在橋長上的比例 (0~1)
    const zPos = (t - 0.5) * length; // 計算該段的 Z 軸座標
    const yCurve = Math.sin(t * Math.PI) * archHeight; // 依據正弦曲線計算微拱高度
    const slope = Math.cos(t * Math.PI) * (archHeight * Math.PI / length); // 計算該段的切線坡度角

    const deckSeg = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, segLen + 0.08), stoneMat); // 建立石板橋面分段
    deckSeg.position.set(0, yCurve - 0.08, zPos); // 設定橋面位置
    deckSeg.rotation.x = -slope; // 配合拱弧傾斜
    deckSeg.castShadow = true; // 開啟陰影投射
    deckSeg.receiveShadow = true; // 開啟陰影接收
    bridgeGroup.add(deckSeg); // 加入群組
    walkableMeshes.push(deckSeg); // 將石橋橋面加入可點擊行走網格清單

    [-1.22, 1.22].forEach((sideX) => { // 在橋面左右兩側建立實心石砌護牆與壓頂石蓋
      const wallH = 0.55 + Math.sin(t * Math.PI) * 0.15; // 護牆高度隨拱橋中央略高
      const wallSeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, wallH, segLen + 0.08), stoneMat); // 建立石砌護牆段
      wallSeg.position.set(sideX, yCurve + wallH * 0.5 - 0.05, zPos); // 放置於橋面兩側
      wallSeg.rotation.x = -slope; // 配合拱弧傾斜
      wallSeg.castShadow = true; // 開啟陰影投射
      wallSeg.receiveShadow = true; // 開啟陰影接收
      bridgeGroup.add(wallSeg); // 加入群組

      const coping = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, segLen + 0.09), trimStoneMat); // 建立護牆頂部石壓頂
      coping.position.set(sideX, yCurve + wallH - 0.01, zPos); // 蓋在護牆最上方
      coping.rotation.x = -slope; // 配合拱弧傾斜
      coping.castShadow = true; // 開啟陰影投射
      bridgeGroup.add(coping); // 加入群組
    }); // 結束左右護牆迴圈
  } // 結束橋面分段迴圈

  const pierPositions = [-0.46, -0.15, 0.15, 0.46]; // 定義四座橋墩與裝飾石柱的橋長比例位置
  pierPositions.forEach((pt, idx) => { // 建立橋頭石柱、橋墩與水下石基座
    const pz = pt * length; // 計算橋墩 Z 座標
    const tNorm = pt + 0.5; // 轉換為 0~1 比例
    const py = Math.sin(tNorm * Math.PI) * archHeight; // 取得對應橋面拱高
    const postH = (idx === 0 || idx === 3) ? 0.72 : 0.78; // 橋頭與中段裝飾石柱高度

    [-1.22, 1.22].forEach((sideX) => { // 在護牆外側建立厚實方形石柱與柱帽
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.34, postH, 0.36), stoneMat); // 方形石柱
      post.position.set(sideX, py + postH * 0.5 - 0.06, pz); // 站立於橋緣
      post.castShadow = true; // 開啟陰影投射
      bridgeGroup.add(post); // 加入群組

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.42), trimStoneMat); // 石柱頂部平帽蓋
      cap.position.set(sideX, py + postH - 0.02, pz); // 蓋在石柱上方
      bridgeGroup.add(cap); // 加入群組
    }); // 結束左右石柱迴圈

    if (idx === 1 || idx === 2) { // 中間兩座橋墩向下延伸入水面支撐拱橋
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.56, 1.05, 0.48), stoneMat); // 橋墩石柱本體
      pier.position.set(0, py - 0.58, pz); // 向下延伸至水面下
      pier.castShadow = true; // 開啟陰影投射
      pier.receiveShadow = true; // 開啟陰影接收
      bridgeGroup.add(pier); // 加入群組
    } // 結束橋墩判斷
  }); // 結束橋墩迴圈


  [-length * 0.5, length * 0.5].forEach((endZ, i) => { // 在石橋兩端加上銜接平台的石階梯
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.32), trimStoneMat); // 石階踏板
    step.position.set(0, -0.04, endZ + (i === 0 ? -0.12 : 0.12)); // 貼齊兩端橋口
    step.receiveShadow = true; // 開啟陰影接收
    bridgeGroup.add(step); // 加入群組
  }); // 結束兩端石階迴圈

  bridgeGroup.position.copy(midPoint); // 將石橋移動至起終點中點
  bridgeGroup.rotation.y = Math.atan2(direction.x, direction.z); // 旋轉石橋對準兩端平台
  scene.add(bridgeGroup); // 將歐式多拱石橋加入場景
} // 結束 createBridge 函式

// 輔助函式：在樹幹或分枝兩點之間建立傾斜的圓柱樹枝
function addBranchSegment(group, startVec, endVec, rBottom, rTop, material) { // 定義建立樹枝線段的函式
  const dir = new THREE.Vector3().subVectors(endVec, startVec); // 計算起點到終點的方向向量
  const len = dir.length(); // 計算樹枝長度
  const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5); // 計算樹枝中點位置
  const geo = new THREE.CylinderGeometry(rTop, rBottom, len, 6); // 建立六角低多邊形圓柱樹枝
  const mesh = new THREE.Mesh(geo, material); // 建立樹枝網格
  mesh.position.copy(mid); // 將樹枝放到中點
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()); // 旋轉樹枝對準目標方向
  mesh.castShadow = true; // 開啟陰影投射
  mesh.receiveShadow = true; // 開啟陰影接收
  group.add(mesh); // 將樹枝加入樹木群組
} // 結束 addBranchSegment 函式

// 輔助函式：在指定中心點周圍散佈多片立體碎葉簇，營造附圖蓬鬆透氣的手繪葉片感
function addLeafCluster(group, center, radius, count, palette, leafScale) { // 定義建立葉簇的函式
  const leafGeo = new THREE.OctahedronGeometry(leafScale, 0); // 建立八面體碎葉幾何體呈現輕盈花葉感
  for (let i = 0; i < count; i++) { // 使用迴圈生成多片交錯的葉片
    const color = palette[i % palette.length]; // 輪流選用調色盤中的深淺層次色
    const leafMat = new THREE.MeshLambertMaterial({ // 建立無反光粉彩葉片材質
      color: color, // 套用葉片顏色
      flatShading: true // 開啟平面著色展現立體切面
    }); // 結束葉片材質設定
    const leaf = new THREE.Mesh(leafGeo, leafMat); // 建立葉片網格
    const theta = Math.random() * Math.PI * 2; // 隨機水平方位角
    const phi = Math.acos(2 * Math.random() - 1); // 隨機球面仰角
    const r = radius * (0.35 + Math.random() * 0.65); // 隨機半徑分佈讓邊緣自然參差
    leaf.position.set( // 設定葉片相對於葉簇中心的 3D 座標
      center.x + r * Math.sin(phi) * Math.cos(theta), // X 座標
      center.y + r * Math.cos(phi) * 0.72, // Y 座標（略微壓扁呈現自然樹冠弧度）
      center.z + r * Math.sin(phi) * Math.sin(theta) // Z 座標
    ); // 結束座標設定
    leaf.scale.set(1.2, 0.55, 1.0); // 將八面體壓扁成片狀葉叢造型
    leaf.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI); // 隨機旋轉葉片角度
    leaf.castShadow = true; // 讓葉叢投射柔和陰影
    leaf.receiveShadow = true; // 讓葉叢之間互相接收明暗陰影
    group.add(leaf); // 將葉片加入樹木群組
  } // 結束葉片迴圈
} // 結束 addLeafCluster 函式

// 依附圖繪畫風格建立不同形狀（spreading/tall/twin/layered）與不同顏色（orange/green/pink/white）的樹木
function createStylizedTree(scene, x, y, z, colorType, shapeType, scale = 1.0, widthScale = 1.0) { // 定義建立多樣化風格樹木的函式，支援高矮縮放與樹冠寬度倍率
  const treeGroup = new THREE.Group(); // 建立樹木群組

  const trunkMat = new THREE.MeshLambertMaterial({ // 建立暖棕色樹幹與樹枝材質
    color: 0x7b5239, // 設定為附圖中的暖咖啡木頭色
    flatShading: true // 開啟平面著色
  }); // 結束樹幹材質設定

  const palettes = { // 定義四種色系（橘紅、綠、粉、白）的多層次粉彩調色盤
    orange: [0xf48c42, 0xffae42, 0xe8613c, 0xffcc5c], // 橘紅色系：楓紅、暖橘、亮琥珀金黃
    green: [0x5ab864, 0x7ad47d, 0x439652, 0x9ee07c], // 綠色系：翠綠、嫩葉綠、深森林綠
    pink: [0xffbed3, 0xffd9e8, 0xf59bb6, 0xfff0f5], // 粉色系：櫻花粉、淡雪粉、桃紅點綴
    white: [0xffffff, 0xf1f5f9, 0xe2eaf2, 0xd7e3ee] // 白色系：純白花雪、淺灰白、冰藍白
  }; // 結束調色盤物件
  const palette = palettes[colorType] || palettes.green; // 取得對應顏色的調色盤（預設為綠色）

  if (shapeType === 'stacked' || shapeType === 'stackedTall') { // 形狀 0：由不同大小球體堆疊而成的低多邊形樹（用於綠色平台）
    const trunkH = shapeType === 'stackedTall' ? 1.85 : 1.45; // 依據造型決定樹幹高度
    addBranchSegment(treeGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, trunkH, 0), 0.2, 0.14, trunkMat); // 建立圓柱主樹幹
    const sphereSpecs = shapeType === 'stackedTall' ? [ // 定義高挑款大小球體堆疊配置
      { r: 0.92, x: 0.0, y: 2.05, z: 0.0, c: palette[0] }, // 底層最大顆綠色球體
      { r: 0.72, x: 0.28, y: 2.75, z: 0.18, c: palette[1] }, // 中下層中型球體
      { r: 0.56, x: -0.22, y: 3.3, z: -0.15, c: palette[2] }, // 中上層較小球體
      { r: 0.38, x: 0.05, y: 3.78, z: 0.05, c: palette[3] } // 頂端最小顆球體
    ] : [ // 定義標準款三層大小球體堆疊配置
      { r: 1.02, x: 0.0, y: 1.85, z: 0.0, c: palette[0] }, // 底層最大顆綠色球體
      { r: 0.76, x: 0.35, y: 2.52, z: 0.22, c: palette[1] }, // 中層中型球體
      { r: 0.54, x: -0.28, y: 2.98, z: -0.18, c: palette[2] } // 頂層較小球體
    ]; // 結束球體堆疊配置陣列
    sphereSpecs.forEach((sp) => { // 逐一建立堆疊的綠色多面體球冠
      const sGeo = new THREE.IcosahedronGeometry(sp.r, 1); // 建立細緻低多邊形球體（細分 1 階呈現圓潤切面）
      const sMat = new THREE.MeshLambertMaterial({ color: sp.c, flatShading: true }); // 建立粉彩啞光材質
      const sMesh = new THREE.Mesh(sGeo, sMat); // 建立球體網格
      sMesh.position.set(sp.x, sp.y, sp.z); // 設定球體堆疊座標
      sMesh.rotation.set(Math.random(), Math.random(), 0); // 隨機微調球體切面角度
      sMesh.castShadow = true; // 讓球體投射柔和陰影
      sMesh.receiveShadow = true; // 讓球體接收陰影
      treeGroup.add(sMesh); // 將球體加入樹木群組
    }); // 結束球體堆疊迴圈
  } else if (shapeType === 'spreading') { // 形狀 1：寬展傘狀大樹（主幹向上分出多條向外伸展的枝椏，如附圖楓樹與櫻花樹）
    addBranchSegment(treeGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.5, 0), 0.2, 0.14, trunkMat); // 主樹幹
    const branches = [ // 定義 5 條向外向上分叉的枝條終點
      new THREE.Vector3(0.0, 2.7, 0.0), // 中央頂端主枝
      new THREE.Vector3(0.95, 2.25, 0.55), // 右前側分枝
      new THREE.Vector3(-0.9, 2.3, 0.45), // 左前側分枝
      new THREE.Vector3(0.75, 2.15, -0.8), // 右後側分枝
      new THREE.Vector3(-0.85, 2.2, -0.7) // 左後側分枝
    ]; // 結束分枝陣列
    branches.forEach((tip) => { // 逐一建立樹枝並在末端長出蓬鬆葉簇
      addBranchSegment(treeGroup, new THREE.Vector3(0, 1.35, 0), tip, 0.11, 0.045, trunkMat); // 畫出分枝
      addLeafCluster(treeGroup, tip, 0.92, 16, palette, 0.24); // 在枝頭加上蓬鬆透氣的葉片簇
    }); // 結束分枝迴圈
    addLeafCluster(treeGroup, new THREE.Vector3(0, 2.95, 0), 0.78, 12, palette, 0.23); // 頂冠補充葉簇讓輪廓飽滿
  } else if (shapeType === 'tall') { // 形狀 2：修長高挑型（高瘦主幹搭配向上收束的枝條與雲朵葉叢）
    addBranchSegment(treeGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 2.4, 0), 0.16, 0.09, trunkMat); // 修長主幹
    const branches = [ // 定義 4 條向上斜伸的細枝
      new THREE.Vector3(0.48, 2.75, 0.35), // 右前上枝
      new THREE.Vector3(-0.48, 2.95, -0.3), // 左後上枝
      new THREE.Vector3(0.35, 3.3, -0.35), // 右後頂枝
      new THREE.Vector3(0, 3.6, 0) // 樹梢頂點
    ]; // 結束分枝陣列
    branches.forEach((tip, idx) => { // 逐一建立高挑枝葉
      const startY = 1.6 + idx * 0.35; // 依序提高分枝起點高度
      addBranchSegment(treeGroup, new THREE.Vector3(0, startY, 0), tip, 0.08, 0.035, trunkMat); // 畫出細枝
      addLeafCluster(treeGroup, tip, 0.7, 13, palette, 0.22); // 加上修長分布的葉簇
    }); // 結束分枝迴圈
  } else if (shapeType === 'twin') { // 形狀 3：雙主幹不對稱分叉型（低處分叉出高低錯落的雙樹冠）
    addBranchSegment(treeGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.75, 0), 0.2, 0.16, trunkMat); // 短粗基部主幹
    const leftTop = new THREE.Vector3(-0.68, 2.35, 0.2); // 左側較高主幹頂點
    const rightTop = new THREE.Vector3(0.62, 1.95, -0.25); // 右側較低主幹頂點
    addBranchSegment(treeGroup, new THREE.Vector3(0, 0.7, 0), leftTop, 0.13, 0.055, trunkMat); // 左斜主幹
    addBranchSegment(treeGroup, new THREE.Vector3(0, 0.7, 0), rightTop, 0.12, 0.05, trunkMat); // 右斜主幹
    addLeafCluster(treeGroup, leftTop, 0.85, 16, palette, 0.23); // 左側主樹冠葉簇
    addLeafCluster(treeGroup, rightTop, 0.75, 14, palette, 0.21); // 右側副樹冠葉簇
    addLeafCluster(treeGroup, new THREE.Vector3(-0.2, 2.75, 0), 0.6, 10, palette, 0.2); // 中上方銜接葉簇
  } else { // 形狀 4：layered 層疊圓錐型（由下而上逐層縮小的三層葉叢）
    addBranchSegment(treeGroup, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 2.9, 0), 0.17, 0.05, trunkMat); // 直立主幹
    addLeafCluster(treeGroup, new THREE.Vector3(0, 1.45, 0), 1.05, 18, palette, 0.24); // 最下層寬大葉簇
    addLeafCluster(treeGroup, new THREE.Vector3(0, 2.25, 0), 0.78, 14, palette, 0.22); // 中層葉簇
    addLeafCluster(treeGroup, new THREE.Vector3(0, 2.95, 0), 0.48, 10, palette, 0.19); // 頂層小葉簇
  } // 結束形狀分岐判斷

  const fallenGeo = new THREE.OctahedronGeometry(0.11, 0); // 建立散落地面落葉的微小幾何體
  for (let i = 0; i < 8; i++) { // 在樹根周圍灑落 8 片落葉呼應附圖地面落葉細節
    const fallenMat = new THREE.MeshLambertMaterial({ // 建立落葉材質
      color: palette[i % palette.length], // 使用同一棵樹的色系
      flatShading: true // 開啟平面著色
    }); // 結束落葉材質設定
    const fallen = new THREE.Mesh(fallenGeo, fallenMat); // 建立落葉網格
    const angle = Math.random() * Math.PI * 2; // 隨機方向角
    const dist = 0.4 + Math.random() * 1.1; // 隨機距離樹幹半徑
    fallen.position.set(Math.cos(angle) * dist, 0.03, Math.sin(angle) * dist); // 平貼放置於地面上
    fallen.scale.set(1.3, 0.25, 0.9); // 壓扁成片狀落葉
    fallen.rotation.y = Math.random() * Math.PI; // 隨機旋轉朝向
    treeGroup.add(fallen); // 將落葉加入樹木群組
  } // 結束落葉迴圈

  treeGroup.scale.set(scale * widthScale, scale, scale * widthScale); // 依據傳入比例縮放整棵樹的高矮與樹冠寬度
  treeGroup.position.set(x, y, z); // 設定整棵樹在平台上的座標
  scene.add(treeGroup); // 將樹木群組加入場景
  obstacles.push({ type: 'circle', x: x, z: z, r: 0.55 * scale }); // 登錄樹木圓形碰撞半徑
} // 結束 createStylizedTree 函式


// 建立歐式木衍架牆面（白灰泥牆＋深棕木樑＋藍格窗）的 Canvas 貼圖
function createHalfTimberTexture() { // 定義木衍架牆面貼圖函式
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas
  canvas.width = 256; // 設定寬度 256 像素
  canvas.height = 256; // 設定高度 256 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#efe6d5'; // 設定暖米白色灰泥牆底色
  ctx.fillRect(0, 0, 256, 256); // 填滿牆面底色

  ctx.strokeStyle = '#73482b'; // 設定深咖啡色木樑顏色
  ctx.lineWidth = 14; // 設定木樑線條寬度
  ctx.strokeRect(7, 7, 242, 242); // 繪製外框木樑
  [85, 170].forEach((x) => { // 繪製垂直木柱
    ctx.beginPath(); // 開始路徑
    ctx.moveTo(x, 0); // 頂端起點
    ctx.lineTo(x, 256); // 底部終點
    ctx.stroke(); // 繪製木柱
  }); // 結束垂直木柱迴圈
  ctx.beginPath(); // 繪製中間橫樑
  ctx.moveTo(0, 128); // 左端起點
  ctx.lineTo(256, 128); // 右端終點
  ctx.stroke(); // 繪製橫樑

  ctx.lineWidth = 10; // 設定斜向支撐木樑寬度
  [[0, 128, 85, 256], [170, 256, 256, 128], [85, 0, 170, 128]].forEach(([x1, y1, x2, y2]) => { // 繪製歐式斜撐木架
    ctx.beginPath(); // 開始路徑
    ctx.moveTo(x1, y1); // 斜樑起點
    ctx.lineTo(x2, y2); // 斜樑終點
    ctx.stroke(); // 繪製斜樑
  }); // 結束斜撐木架迴圈

  [[22, 28], [190, 28], [106, 152]].forEach(([wx, wy]) => { // 在牆格內繪製藍底白框窗戶
    ctx.fillStyle = '#335985'; // 設定深藍色玻璃窗面
    ctx.fillRect(wx, wy, 44, 54); // 繪製窗戶矩形
    ctx.strokeStyle = '#ffffff'; // 設定白色窗框
    ctx.lineWidth = 3; // 設定窗格細線
    ctx.strokeRect(wx, wy, 44, 54); // 繪製外窗框
    ctx.beginPath(); // 開始繪製十字窗格
    ctx.moveTo(wx + 22, wy); // 垂直中線起點
    ctx.lineTo(wx + 22, wy + 54); // 垂直中線終點
    ctx.moveTo(wx, wy + 27); // 水平中線起點
    ctx.lineTo(wx + 44, wy + 27); // 水平中線終點
    ctx.stroke(); // 繪製十字窗格
  }); // 結束窗戶繪製迴圈

  return new THREE.CanvasTexture(canvas); // 回傳木衍架貼圖
} // 結束 createHalfTimberTexture 函式

// 建立石砌一樓基座與露台牆面的 Canvas 貼圖
function createStoneWallTexture() { // 定義石牆貼圖函式
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas
  canvas.width = 256; // 設定寬度 256 像素
  canvas.height = 128; // 設定高度 128 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#c4bfb4'; // 設定灰石縫底色
  ctx.fillRect(0, 0, 256, 128); // 填滿底色

  const stoneColors = ['#ddd8cd', '#cec9bd', '#b8b2a6', '#e4dfd5']; // 定義淺灰暖石塊多層次配色
  for (let row = 0; row < 8; row++) { // 使用迴圈繪製交錯石磚
    const offset = (row % 2) * 16; // 奇偶列交錯偏移
    for (let col = -1; col < 8; col++) { // 繪製該列每塊石頭
      ctx.fillStyle = stoneColors[(row * 5 + col + 8) % stoneColors.length]; // 輪流選用石塊顏色
      ctx.fillRect(col * 32 + offset + 2, row * 16 + 2, 28, 12); // 繪製石塊保留灰縫
    } // 結束單列石塊迴圈
  } // 結束石磚列迴圈

  const tex = new THREE.CanvasTexture(canvas); // 轉換為 Three.js 貼圖
  tex.wrapS = THREE.RepeatWrapping; // 設定水平重複
  tex.wrapT = THREE.RepeatWrapping; // 設定垂直重複
  return tex; // 回傳石牆貼圖
} // 結束 createStoneWallTexture 函式

// 依附圖歐式木衍架建築設計（含左側綠尖頂圓塔、石砌基座露台、斜屋頂、老虎窗與煙囪）
function createEuropeanBuilding(scene, x, y, z, rotY) { // 定義建立歐式建築的函式
  const bGroup = new THREE.Group(); // 建立建築整體群組

  const timberTex = createHalfTimberTexture(); // 取得木衍架白牆貼圖
  const stoneTex = createStoneWallTexture(); // 取得石砌基座貼圖
  const timberMat = new THREE.MeshLambertMaterial({ map: timberTex }); // 建立木衍架牆面材質
  const stoneMat = new THREE.MeshLambertMaterial({ map: stoneTex }); // 建立石砌牆面材質
  const plasterMat = new THREE.MeshLambertMaterial({ color: 0xefe6d5 }); // 建立暖米白灰泥材質
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x7b4e2d, flatShading: true }); // 建立深棕木頭材質
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x7a6b61, flatShading: true }); // 建立灰棕色瓦片斜屋頂材質
  const spireMat = new THREE.MeshLambertMaterial({ color: 0x4b6855, flatShading: true }); // 建立左側尖塔墨綠色屋頂材質
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xd4a448 }); // 建立屋頂飾針古銅金色材質
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf7f5f0 }); // 建立煙囪純白色材質

  const mainGround = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 2.2), plasterMat); // 建立右側主棟一樓白牆基座
  mainGround.position.set(0.75, 0.525, -0.1); // 設定主棟一樓位置
  mainGround.castShadow = true; // 開啟陰影投射
  mainGround.receiveShadow = true; // 開啟陰影接收
  bGroup.add(mainGround); // 加入建築群組

  const mainUpper = new THREE.Mesh(new THREE.BoxGeometry(2.78, 1.55, 2.38), timberMat); // 建立右側主棟二、三樓凸出木衍架層
  mainUpper.position.set(0.75, 1.825, -0.1); // 設定略微外挑的二、三樓位置
  mainUpper.castShadow = true; // 開啟陰影投射
  mainUpper.receiveShadow = true; // 開啟陰影接收
  bGroup.add(mainUpper); // 加入建築群組

  const roofPrismGeo = new THREE.CylinderGeometry(1.45, 1.45, 2.95, 3); // 利用三角柱建立主棟雙坡斜屋頂
  const mainRoof = new THREE.Mesh(roofPrismGeo, roofMat); // 建立主棟斜屋頂網格
  mainRoof.rotation.z = Math.PI * 0.5; // 橫放三角柱使屋脊左右延伸
  mainRoof.rotation.x = Math.PI * 0.5; // 調整三角形底邊朝下
  mainRoof.scale.set(1.0, 1.0, 0.88); // 微調屋頂坡度比例
  mainRoof.position.set(0.75, 3.05, -0.1); // 放置於主棟上方
  mainRoof.castShadow = true; // 開啟陰影投射
  mainRoof.receiveShadow = true; // 開啟陰影接收
  bGroup.add(mainRoof); // 加入建築群組

  [0.15, 1.35].forEach((dx) => { // 在主屋頂前方加上兩座可愛的三角形老虎窗
    const dormerBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.42), timberMat); // 建立老虎窗主體
    dormerBody.position.set(dx, 3.02, 0.65); // 嵌入斜屋頂前方
    dormerBody.castShadow = true; // 開啟陰影投射
    bGroup.add(dormerBody); // 加入群組

    const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 4), roofMat); // 建立老虎窗小尖頂
    dormerRoof.position.set(dx, 3.32, 0.65); // 放置於老虎窗上方
    dormerRoof.rotation.y = Math.PI * 0.25; // 對齊正方向
    bGroup.add(dormerRoof); // 加入群組
  }); // 結束老虎窗迴圈

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), whiteMat); // 建立白色煙囪
  chimney.position.set(1.05, 3.72, -0.25); // 立於主屋脊旁
  chimney.castShadow = true; // 開啟陰影投射
  bGroup.add(chimney); // 加入建築群組

  const sideGround = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 1.55), stoneMat); // 建立左側附屬翼樓石砌拱門基座
  sideGround.position.set(-1.15, 0.525, 0.15); // 設定左側石砌基座位置
  sideGround.castShadow = true; // 開啟陰影投射
  sideGround.receiveShadow = true; // 開啟陰影接收
  bGroup.add(sideGround); // 加入建築群組

  const archVoid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.62, 12), woodMat); // 建立一樓深色拱門洞視覺裝飾
  archVoid.rotation.x = Math.PI * 0.5; // 轉成前後貫穿方向
  archVoid.position.set(-1.15, 0.42, 0.15); // 放置於石砌基座中央
  bGroup.add(archVoid); // 加入建築群組

  const sideUpper = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.35, 1.65), timberMat); // 建立左側翼樓木衍架二樓
  sideUpper.position.set(-1.15, 1.725, 0.15); // 放置於石砌拱門上方
  sideUpper.castShadow = true; // 開啟陰影投射
  sideUpper.receiveShadow = true; // 開啟陰影接收
  bGroup.add(sideUpper); // 加入建築群組

  const sideRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.75, 3), roofMat); // 建立左側翼樓斜屋頂
  sideRoof.rotation.z = Math.PI * 0.5; // 橫放三角柱
  sideRoof.rotation.x = Math.PI * 0.5; // 底邊朝下
  sideRoof.position.set(-1.15, 2.75, 0.15); // 放置於翼樓上方
  sideRoof.castShadow = true; // 開啟陰影投射
  bGroup.add(sideRoof); // 加入建築群組

  const towerX = -1.78; // 定義左後方高塔的 X 座標
  const towerZ = -0.82; // 定義左後方高塔的 Z 座標
  const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 2.55, 8), plasterMat); // 建立八角高塔下半部米白塔身
  towerBase.position.set(towerX, 1.275, towerZ); // 設定塔身位置
  towerBase.castShadow = true; // 開啟陰影投射
  towerBase.receiveShadow = true; // 開啟陰影接收
  bGroup.add(towerBase); // 加入建築群組

  const towerTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.6, 0.85, 8), timberMat); // 建立高塔上層木衍架瞭望段
  towerTurret.position.set(towerX, 2.95, towerZ); // 設定上層瞭望段位置
  towerTurret.castShadow = true; // 開啟陰影投射
  bGroup.add(towerTurret); // 加入建築群組

  const spireCone = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.45, 8), spireMat); // 建立高聳的墨綠色八角錐形塔頂
  spireCone.position.set(towerX, 4.05, towerZ); // 放置於塔樓頂端
  spireCone.castShadow = true; // 開啟陰影投射
  bGroup.add(spireCone); // 加入建築群組

  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 8), woodMat); // 建立尖塔頂端小鐘樓燈亭
  cupola.position.set(towerX, 4.86, towerZ); // 放置於大錐頂上方
  bGroup.add(cupola); // 加入建築群組

  const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 8), spireMat); // 建立小鐘樓最頂端細尖錐
  cupolaRoof.position.set(towerX, 5.22, towerZ); // 放置於小鐘樓上方
  bGroup.add(cupolaRoof); // 加入建築群組

  const spireFinial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), goldMat); // 建立尖塔頂端金色球飾
  spireFinial.position.set(towerX, 5.46, towerZ); // 放置於最高點
  bGroup.add(spireFinial); // 加入建築群組

  const terrace = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.62, 0.95), stoneMat); // 建立主棟前方的石砌露台基座
  terrace.position.set(0.75, 0.31, 1.38); // 設定露台位置
  terrace.castShadow = true; // 開啟陰影投射
  terrace.receiveShadow = true; // 開啟陰影接收
  bGroup.add(terrace); // 加入建築群組

  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 0.07), woodMat); // 建立露台前方木欄杆
  frontRail.position.set(0.75, 0.76, 1.82); // 放置於露台前緣
  frontRail.castShadow = true; // 開啟陰影投射
  bGroup.add(frontRail); // 加入建築群組

  const sideBalcony = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 1.35), woodMat); // 建立右側二樓懸空木陽台
  sideBalcony.position.set(2.22, 1.75, -0.1); // 掛在右側牆面二樓位置
  sideBalcony.castShadow = true; // 開啟陰影投射
  bGroup.add(sideBalcony); // 加入建築群組

  bGroup.position.set(x, y, z); // 設定整座歐式建築在綠色平台上的位置
  bGroup.rotation.y = rotY; // 設定建築朝向角度
  scene.add(bGroup); // 將歐式建築加入場景
  obstacles.push({ type: 'box', x: x, z: z, halfW: 2.35, halfD: 1.95, rotY: rotY }); // 登錄歐式建築矩形碰撞框
} // 結束 createEuropeanBuilding 函式

// 用方塊與圓柱拼出插畫風低多邊形長椅（支援自訂木頭顏色）
function createBench(scene, x, y, z, rotY, woodColor = 0xd99b52) { // 定義建立長椅的函式，預設暖木色
  const benchGroup = new THREE.Group(); // 建立長椅群組

  const woodMat = new THREE.MeshLambertMaterial({ // 建立木頭椅面材質
    color: woodColor, // 套用傳入的木頭顏色（如橘色平台使用深咖色）
    flatShading: true // 開啟平面著色
  }); // 結束木頭材質設定
  const metalMat = new THREE.MeshLambertMaterial({ // 建立金屬椅腳材質
    color: 0x4b5563 // 設定柔和深鐵灰色
  }); // 結束金屬材質設定

  const seatGeo = new THREE.BoxGeometry(1.9, 0.14, 0.62); // 建立長椅坐墊方塊幾何體
  const seatMesh = new THREE.Mesh(seatGeo, woodMat); // 建立坐墊網格
  seatMesh.position.set(0, 0.42, 0); // 設定坐墊高度
  seatMesh.castShadow = true; // 讓坐墊投射陰影
  seatMesh.receiveShadow = true; // 讓坐墊接收陰影
  benchGroup.add(seatMesh); // 將坐墊加入長椅群組

  const backGeo = new THREE.BoxGeometry(1.9, 0.42, 0.12); // 建立長椅靠背方塊幾何體
  const backMesh = new THREE.Mesh(backGeo, woodMat); // 建立靠背網格
  backMesh.position.set(0, 0.72, -0.26); // 設定靠背位置
  backMesh.rotation.x = -0.15; // 微微向後傾斜
  backMesh.castShadow = true; // 讓靠背投射陰影
  backMesh.receiveShadow = true; // 讓靠背接收陰影
  benchGroup.add(backMesh); // 將靠背加入長椅群組

  const legPositions = [ // 定義四支圓柱椅腳的 XZ 座標
    [-0.75, -0.2], // 左後腳
    [0.75, -0.2], // 右後腳
    [-0.75, 0.2], // 左前腳
    [0.75, 0.2] // 右前腳
  ]; // 結束椅腳座標陣列

  legPositions.forEach(([lx, lz]) => { // 逐一建立四支圓柱椅腳
    const legGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.42, 6); // 建立六角圓柱椅腳
    const legMesh = new THREE.Mesh(legGeo, metalMat); // 建立椅腳網格
    legMesh.position.set(lx, 0.21, lz); // 放置於坐墊下方
    legMesh.castShadow = true; // 讓椅腳投射陰影
    benchGroup.add(legMesh); // 將椅腳加入長椅群組
  }); // 結束椅腳建立迴圈

  benchGroup.position.set(x, y, z); // 設定長椅於平台上的座標
  benchGroup.rotation.y = rotY; // 設定長椅的面向角度
  scene.add(benchGroup); // 將長椅群組加入場景
  obstacles.push({ type: 'box', x: x, z: z, halfW: 1.0, halfD: 0.42, rotY: rotY }); // 登錄長椅矩形碰撞框
} // 結束 createBench 函式


// 建立城堡白牆細緻石磚砌紋與水平線腳貼圖
function createCastleWallTexture() { // 定義城堡牆面石紋貼圖函式
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas
  canvas.width = 256; // 設定寬度 256 像素
  canvas.height = 256; // 設定高度 256 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#f4f1ea'; // 設定暖米白色牆面底色
  ctx.fillRect(0, 0, 256, 256); // 填滿底色

  ctx.strokeStyle = '#e2dcd0'; // 設定淡米灰色石磚接縫線條
  ctx.lineWidth = 2; // 設定細緻接縫線寬
  for (let y = 0; y < 256; y += 32) { // 繪製水平砌磚縫線
    ctx.beginPath(); // 開始路徑
    ctx.moveTo(0, y); // 左端起點
    ctx.lineTo(256, y); // 右端終點
    ctx.stroke(); // 繪製水平線
    const shift = ((y / 32) % 2) * 32; // 奇偶列交錯半塊磚偏移
    for (let x = shift; x < 256; x += 64) { // 繪製垂直砌磚縫線
      ctx.beginPath(); // 開始路徑
      ctx.moveTo(x, y); // 上端起點
      ctx.lineTo(x, y + 32); // 下端終點
      ctx.stroke(); // 繪製垂直線
    } // 結束垂直縫線迴圈
  } // 結束水平縫線迴圈

  const tex = new THREE.CanvasTexture(canvas); // 轉換為 Three.js 貼圖
  tex.wrapS = THREE.RepeatWrapping; // 設定水平重複
  tex.wrapT = THREE.RepeatWrapping; // 設定垂直重複
  tex.repeat.set(2, 2); // 設定貼圖重複次數讓石紋更細緻
  return tex; // 回傳城堡牆面貼圖
} // 結束 createCastleWallTexture 函式

// 建立城堡穹頂與塔頂的瓦片／棱紋貼圖
function createCastleRoofTexture() { // 定義城堡屋頂紋路貼圖函式
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas
  canvas.width = 256; // 設定寬度 256 像素
  canvas.height = 256; // 設定高度 256 像素
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#bda282'; // 設定暖奶茶米棕色底色
  ctx.fillRect(0, 0, 256, 256); // 填滿底色

  ctx.strokeStyle = '#a48766'; // 設定略深的瓦片條紋線條
  ctx.lineWidth = 3; // 設定線條寬度
  for (let x = 0; x < 256; x += 24) { // 繪製直向屋頂棱紋
    ctx.beginPath(); // 開始路徑
    ctx.moveTo(x, 0); // 上端起點
    ctx.lineTo(x, 256); // 下端終點
    ctx.stroke(); // 繪製直向條紋
  } // 結束直向條紋迴圈
  for (let y = 0; y < 256; y += 32) { // 繪製橫向層疊瓦片線
    ctx.beginPath(); // 開始路徑
    ctx.moveTo(0, y); // 左端起點
    ctx.lineTo(256, y); // 右端終點
    ctx.stroke(); // 繪製橫向瓦線
  } // 結束橫向瓦線迴圈

  const tex = new THREE.CanvasTexture(canvas); // 轉換為 Three.js 貼圖
  tex.wrapS = THREE.RepeatWrapping; // 設定水平重複
  tex.wrapT = THREE.RepeatWrapping; // 設定垂直重複
  return tex; // 回傳屋頂紋路貼圖
} // 結束 createCastleRoofTexture 函式

// 輔助函式：建立帶有米棕色拱形窗框的發光歐式拱窗
function addCastleArchedWindow(group, x, y, z, rotY, scale, trimMat, glowMat) { // 定義建立帶框拱窗的函式
  const winGroup = new THREE.Group(); // 建立單扇窗戶群組

  const frameBox = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.05), trimMat); // 建立矩形外窗框
  winGroup.add(frameBox); // 加入窗戶群組

  const frameArch = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10), trimMat); // 建立半圓拱頂窗框
  frameArch.rotation.x = Math.PI * 0.5; // 轉成前後方向
  frameArch.position.y = 0.11; // 放置於矩形窗框頂端
  winGroup.add(frameArch); // 加入窗戶群組

  const glassBox = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, 0.06), glowMat); // 建立暖黃發光窗玻璃
  glassBox.position.z = 0.006; // 略微凸出於窗框前
  winGroup.add(glassBox); // 加入窗戶群組

  const glassArch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), glowMat); // 建立發光半圓拱頂玻璃
  glassArch.rotation.x = Math.PI * 0.5; // 轉成前後方向
  glassArch.position.set(0, 0.09, 0.006); // 放置於玻璃頂端
  winGroup.add(glassArch); // 加入窗戶群組

  winGroup.scale.set(scale, scale, scale); // 依需求縮放窗戶大小
  winGroup.position.set(x, y, z); // 設定窗戶位置
  winGroup.rotation.y = rotY; // 設定窗戶朝向
  group.add(winGroup); // 將窗戶加入城堡群組
} // 結束 addCastleArchedWindow 函式

// 依附圖歐式白米色圓頂城堡設計（中央穹頂主樓、對稱尖塔群、石磚紋路、多層帶框拱窗與城垛細節）
function createEuropeanCastle(scene, x, y, z, rotY) { // 定義建立歐式圓頂城堡的函式
  const cGroup = new THREE.Group(); // 建立城堡整體群組

  const wallTex = createCastleWallTexture(); // 取得城堡白牆石磚紋貼圖
  const roofTex = createCastleRoofTexture(); // 取得城堡屋頂瓦片棱紋貼圖
  const whiteMat = new THREE.MeshLambertMaterial({ map: wallTex }); // 建立帶石紋的米白牆體材質
  const beigeMat = new THREE.MeshLambertMaterial({ map: roofTex, flatShading: true }); // 建立帶瓦紋的暖米棕屋頂材質
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xb09372 }); // 建立純色暖米棕窗框與線腳材質
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }); // 建立暖黃發光拱門與窗戶材質

  const mainHall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 1.7), whiteMat); // 建立中央雙層宮殿主體
  mainHall.position.set(0, 0.675, 0); // 設定主體高度中心
  mainHall.castShadow = true; // 開啟陰影投射
  mainHall.receiveShadow = true; // 開啟陰影接收
  cGroup.add(mainHall); // 加入城堡群組

  const hallBelt = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.06, 1.76), trimMat); // 建立一、二樓之間的水平裝飾腰線
  hallBelt.position.set(0, 0.85, 0); // 環繞主樓中段
  cGroup.add(hallBelt); // 加入城堡群組

  const terraceCornice = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.07, 1.78), trimMat); // 建立二樓頂端出簷線腳
  terraceCornice.position.set(0, 1.36, 0); // 放置於主樓頂緣
  cGroup.add(terraceCornice); // 加入城堡群組

  for (let rx = -0.85; rx <= 0.85; rx += 0.17) { // 在二樓退縮露台前方加上細緻的歐式欄杆柱
    const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.05), trimMat); // 建立小欄杆立柱
    baluster.position.set(rx, 1.46, 0.82); // 沿二樓前緣排列
    cGroup.add(baluster); // 加入城堡群組
  } // 結束欄杆立柱迴圈
  const handrail = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.04, 0.08), trimMat); // 建立二樓露台橫向扶手
  handrail.position.set(0, 1.54, 0.82); // 蓋在欄杆柱上方
  cGroup.add(handrail); // 加入城堡群組

  const upperHall = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 1.35), whiteMat); // 建立中央三樓退縮立面
  upperHall.position.set(0, 1.675, -0.05); // 設定三樓高度中心
  upperHall.castShadow = true; // 開啟陰影投射
  cGroup.add(upperHall); // 加入城堡群組

  for (let cx = -0.8; cx <= 0.8; cx += 0.2) { // 在三樓頂緣加上一排小型凸齒城垛
    const upperMerlon = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.08), trimMat); // 建立三樓頂部城垛齒
    upperMerlon.position.set(cx, 2.04, 0.6); // 沿三樓前緣排列
    cGroup.add(upperMerlon); // 加入城堡群組
  } // 結束三樓城垛迴圈

  [-0.75, -0.25, 0.25, 0.75].forEach((px) => { // 在三樓窗戶之間加上垂直裝飾壁柱
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.06), trimMat); // 建立垂直壁柱
    pilaster.position.set(px, 1.68, 0.63); // 貼附於三樓正面
    cGroup.add(pilaster); // 加入城堡群組
  }); // 結束壁柱迴圈

  const domeDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.45, 8), trimMat); // 建立八角圓頂鼓座
  domeDrum.position.set(0, 2.22, -0.05); // 放置於三樓上方
  domeDrum.castShadow = true; // 開啟陰影投射
  cGroup.add(domeDrum); // 加入城堡群組

  [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5].forEach((ang) => { // 在圓頂鼓座四面加上發光小拱窗
    const wx = Math.sin(ang) * 0.68; // 計算鼓座窗戶 X 座標
    const wz = -0.05 + Math.cos(ang) * 0.68; // 計算鼓座窗戶 Z 座標
    addCastleArchedWindow(cGroup, wx, 2.24, wz, ang, 0.72, trimMat, glowMat); // 建立鼓座拱窗
  }); // 結束鼓座拱窗迴圈

  const mainDome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), beigeMat); // 建立中央八角棱紋大圓頂
  mainDome.position.set(0, 2.42, -0.05); // 放置於鼓座上方
  mainDome.castShadow = true; // 開啟陰影投射
  cGroup.add(mainDome); // 加入城堡群組

  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.26, 10), whiteMat); // 建立圓頂上方白色小亭塔
  cupola.position.set(0, 3.16, -0.05); // 放置於大圓頂正上方
  cGroup.add(cupola); // 加入城堡群組

  for (let i = 0; i < 6; i++) { // 在白色小亭塔周圍加上小透光窗格
    const a = (i / 6) * Math.PI * 2; // 等距角度
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.04), glowMat); // 建立小亭塔豎窗
    slit.position.set(Math.sin(a) * 0.22, 3.16, -0.05 + Math.cos(a) * 0.22); // 放置於亭塔表面
    slit.rotation.y = a; // 朝向外側
    cGroup.add(slit); // 加入群組
  } // 結束小亭塔窗格迴圈

  const cupolaSpire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 10), beigeMat); // 建立小亭塔尖錐頂
  cupolaSpire.position.set(0, 3.55, -0.05); // 放置於小亭塔上方
  cupolaSpire.castShadow = true; // 開啟陰影投射
  cGroup.add(cupolaSpire); // 加入城堡群組

  const topNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.35, 6), trimMat); // 建立最高處細尖避雷針
  topNeedle.position.set(0, 3.92, -0.05); // 放置於最頂端
  cGroup.add(topNeedle); // 加入城堡群組

  const gatePediment = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.28, 3), trimMat); // 建立正門上方三角形山牆
  gatePediment.rotation.x = Math.PI * 0.5; // 轉正三角形面對前方
  gatePediment.position.set(0, 0.92, 0.92); // 放置於主樓正前方
  gatePediment.scale.set(1.2, 1.0, 0.55); // 壓扁成寬扁山牆比例
  cGroup.add(gatePediment); // 加入城堡群組

  [-0.42, 0.42].forEach((px) => { // 在正門拱門左右兩側加上裝飾門柱
    const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.66, 0.12), trimMat); // 建立門口石柱
    gatePillar.position.set(px, 0.33, 0.93); // 站立於拱門兩側
    cGroup.add(gatePillar); // 加入群組
  }); // 結束門柱迴圈

  const gateArch = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12), glowMat); // 建立正門發光圓拱門洞
  gateArch.rotation.x = Math.PI * 0.5; // 轉成前後方向
  gateArch.position.set(0, 0.36, 0.94); // 放置於正門中央
  cGroup.add(gateArch); // 加入城堡群組

  const gateLower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.14), glowMat); // 補齊發光拱門下半部矩形
  gateLower.position.set(0, 0.18, 0.94); // 放置於拱門下方
  cGroup.add(gateLower); // 加入城堡群組

  [-0.5, 0, 0.5].forEach((wx) => { // 在主樓二樓與三樓正面加上帶窗框的發光拱窗
    addCastleArchedWindow(cGroup, wx, 1.12, 0.86, 0, 0.85, trimMat, glowMat); // 二樓帶框拱窗
    addCastleArchedWindow(cGroup, wx * 0.95, 1.68, 0.63, 0, 0.78, trimMat, glowMat); // 三樓帶框拱窗
  }); // 結束正面拱窗迴圈

  [-1, 1].forEach((side) => { // 在主樓左右側面加上帶框拱窗
    addCastleArchedWindow(cGroup, side * 1.16, 1.12, -0.1, side * Math.PI * 0.5, 0.82, trimMat, glowMat); // 二樓側面拱窗
    addCastleArchedWindow(cGroup, side * 0.88, 1.68, -0.05, side * Math.PI * 0.5, 0.72, trimMat, glowMat); // 三樓側面拱窗
  }); // 結束側面拱窗迴圈

  const towerSpecs = [ // 定義對稱高塔與前方小塔的位置與尺寸
    { x: -1.35, z: 0.35, r: 0.32, h: 1.85, roofH: 0.78 }, // 左側高塔
    { x: 1.35, z: 0.35, r: 0.32, h: 1.85, roofH: 0.78 }, // 右側高塔
    { x: -0.78, z: 0.88, r: 0.22, h: 1.18, roofH: 0.52 }, // 左前小塔
    { x: 0.78, z: 0.88, r: 0.22, h: 1.18, roofH: 0.52 } // 右前小塔
  ]; // 結束塔樓設定陣列

  towerSpecs.forEach((tw) => { // 逐一建立對稱圓塔、腰線環、塔窗與尖頂
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(tw.r, tw.r * 1.04, tw.h, 12), whiteMat); // 塔身圓柱
    shaft.position.set(tw.x, tw.h * 0.5, tw.z); // 設定塔身高度
    shaft.castShadow = true; // 開啟陰影投射
    shaft.receiveShadow = true; // 開啟陰影接收
    cGroup.add(shaft); // 加入群組

    [tw.h * 0.38, tw.h * 0.75].forEach((by) => { // 在塔身加上水平裝飾腰線環
      const belt = new THREE.Mesh(new THREE.TorusGeometry(tw.r * 1.03, 0.02, 6, 16), trimMat); // 建立塔身環圈
      belt.rotation.x = Math.PI * 0.5; // 水平擺放
      belt.position.set(tw.x, by, tw.z); // 放置於塔身對應高度
      cGroup.add(belt); // 加入群組
    }); // 結束塔身腰線迴圈

    addCastleArchedWindow(cGroup, tw.x, tw.h * 0.56, tw.z + tw.r, 0, tw.r * 2.1, trimMat, glowMat); // 在塔身正面加上發光拱窗
    if (tw.h > 1.5) { // 較高的側塔額外加一扇下層拱窗
      addCastleArchedWindow(cGroup, tw.x, tw.h * 0.24, tw.z + tw.r * 1.02, 0, tw.r * 2.0, trimMat, glowMat); // 下層塔窗
    } // 結束高塔下層窗判斷

    const corbel = new THREE.Mesh(new THREE.CylinderGeometry(tw.r * 1.24, tw.r * 1.02, 0.24, 12), whiteMat); // 塔頂外擴城垛環
    corbel.position.set(tw.x, tw.h + 0.1, tw.z); // 放置於塔身頂端
    corbel.castShadow = true; // 開啟陰影投射
    cGroup.add(corbel); // 加入群組

    for (let k = 0; k < 8; k++) { // 在塔頂城垛環周圍加上一圈小瞭望窗與齒紋
      const ka = (k / 8) * Math.PI * 2; // 環繞角度
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.04), trimMat); // 建立城垛暗孔紋路
      slot.position.set(tw.x + Math.sin(ka) * tw.r * 1.2, tw.h + 0.12, tw.z + Math.cos(ka) * tw.r * 1.2); // 貼於城垛環外緣
      slot.rotation.y = ka; // 朝向外側
      cGroup.add(slot); // 加入群組
    } // 結束城垛環紋路迴圈

    const cone = new THREE.Mesh(new THREE.ConeGeometry(tw.r * 1.28, tw.roofH, 12), beigeMat); // 塔頂圓錐屋頂
    cone.position.set(tw.x, tw.h + 0.22 + tw.roofH * 0.5, tw.z); // 放置於城垛環上方
    cone.castShadow = true; // 開啟陰影投射
    cGroup.add(cone); // 加入群組

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.25, 6), trimMat); // 塔頂細尖針
    pin.position.set(tw.x, tw.h + 0.22 + tw.roofH + 0.12, tw.z); // 放置於錐頂上方
    cGroup.add(pin); // 加入群組
  }); // 結束塔樓迴圈

  [-0.95, 0.95].forEach((rx) => { // 在主樓後方加上兩座平頂城垛副塔，增加城堡前後層次感
    const rearTower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 2.05, 10), whiteMat); // 後方副塔塔身
    rearTower.position.set(rx, 1.025, -0.72); // 放置於主樓後側
    rearTower.castShadow = true; // 開啟陰影投射
    cGroup.add(rearTower); // 加入群組

    const rearTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.27, 0.2, 10), trimMat); // 後方副塔頂部城垛環
    rearTop.position.set(rx, 2.12, -0.72); // 放置於副塔頂端
    cGroup.add(rearTop); // 加入群組
  }); // 結束後方副塔迴圈

  [-1.55, 1.55].forEach((sx) => { // 建立左右兩側弧形延伸的白色城牆與米棕城垛
    const wingWall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.22), whiteMat); // 側翼城牆本體
    wingWall.position.set(sx, 0.36, 0.15); // 放置於主樓兩側
    wingWall.rotation.y = sx < 0 ? -0.45 : 0.45; // 微微向前包圍形成環抱感
    wingWall.castShadow = true; // 開啟陰影投射
    wingWall.receiveShadow = true; // 開啟陰影接收
    cGroup.add(wingWall); // 加入群組

    const wingTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.26), trimMat); // 側翼城牆頂緣
    wingTop.position.set(sx, 0.76, 0.15); // 蓋在城牆頂端
    wingTop.rotation.y = sx < 0 ? -0.45 : 0.45; // 同步角度
    cGroup.add(wingTop); // 加入群組
  }); // 結束側翼城牆迴圈

  for (let i = -5; i <= 5; i++) { // 在城堡前方設置一排帶鋸齒城垛的低矮外牆
    const angle = i * 0.14; // 沿微彎弧線排列
    const wx = Math.sin(angle) * 2.15; // 計算 X 座標
    const wz = Math.cos(angle) * 1.45 - 0.15; // 計算前方 Z 座標
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.14), whiteMat); // 外牆段
    seg.position.set(wx, 0.16, wz); // 放置於地面
    seg.rotation.y = angle; // 沿弧線轉向
    seg.castShadow = true; // 開啟陰影投射
    cGroup.add(seg); // 加入群組

    if (i % 2 === 0) { // 每隔一段加上凹凸城垛齒
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.16), trimMat); // 米棕色城垛齒
      merlon.position.set(wx, 0.38, wz); // 放置於外牆頂端
      merlon.rotation.y = angle; // 同步角度
      cGroup.add(merlon); // 加入群組
    } // 結束城垛齒判斷
  } // 結束前方城牆迴圈

  cGroup.scale.set(2, 2, 2); // 將粉色平台的歐式城堡整體放大 2 倍
  cGroup.position.set(x, y, z); // 設定歐式圓頂城堡在粉色平台上的位置
  cGroup.rotation.y = rotY; // 設定城堡朝向角度
  scene.add(cGroup); // 將歐式圓頂城堡加入場景
  obstacles.push({ type: 'box', x: x, z: z, halfW: 3.8, halfD: 2.7, rotY: rotY }); // 登錄放大 2 倍城堡的矩形碰撞框
} // 結束 createEuropeanCastle 函式


// 輔助函式：建立教堂專用的深木門或藍灰哥德式拱窗
function addCathedralArch(group, x, y, z, w, h, mat, frameMat) { // 定義建立教堂拱門或拱窗的函式
  const archGroup = new THREE.Group(); // 建立拱形元件群組
  const rect = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.65, 0.05), mat); // 建立下半部矩形門窗面
  rect.position.y = -h * 0.175; // 往下對齊
  archGroup.add(rect); // 加入群組

  const top = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, 0.05, 10), mat); // 建立上半部半圓拱頂
  top.rotation.x = Math.PI * 0.5; // 轉成前後方向
  top.position.y = h * 0.15; // 放置於矩形上方
  archGroup.add(top); // 加入群組

  if (frameMat) { // 若有傳入外框材質則加上拱框線條
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, h * 0.7, 0.03), frameMat); // 建立外框底板
    frame.position.set(0, -h * 0.175, -0.012); // 略微退後於門窗面
    archGroup.add(frame); // 加入群組
  } // 結束外框判斷

  archGroup.position.set(x, y, z); // 設定拱門或拱窗位置
  group.add(archGroup); // 加入教堂群組
} // 結束 addCathedralArch 函式

// 依附圖橘色平台教堂設計（米黃砂岩牆體、深紅磚色三座尖塔與圓頂、金色圓鐘與雙側翼樓）
function createCathedral(scene, x, y, z, rotY) { // 定義建立歐式教堂的函式
  const catGroup = new THREE.Group(); // 建立教堂整體群組

  const creamMat = new THREE.MeshLambertMaterial({ color: 0xf0e1c6 }); // 建立米黃砂岩主牆材質
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xd9c29c }); // 建立略深的砂岩線腳與腰線材質
  const redRoofMat = new THREE.MeshLambertMaterial({ color: 0x8b2e26, flatShading: true }); // 建立深酒紅瓦片尖塔與屋頂材質
  const woodDoorMat = new THREE.MeshLambertMaterial({ color: 0x5c2810 }); // 建立深咖啡木門材質
  const windowMat = new THREE.MeshLambertMaterial({ color: 0x485e6b }); // 建立藍灰色哥德玻璃窗材質
  const clockMat = new THREE.MeshLambertMaterial({ color: 0xe5a138 }); // 建立正面金色圓鐘面材質
  const darkMetalMat = new THREE.MeshLambertMaterial({ color: 0x2c2420 }); // 建立鐘面指針深色材質

  const naveBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.45, 2.2), creamMat); // 建立教堂中央正殿矩形主體
  naveBody.position.set(0, 0.725, 0); // 設定正殿高度中心
  naveBody.castShadow = true; // 開啟陰影投射
  naveBody.receiveShadow = true; // 開啟陰影接收
  catGroup.add(naveBody); // 加入教堂群組

  const naveGable = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 2.22, 3), creamMat); // 建立正殿三角山牆與斜屋頂基底
  naveGable.rotation.x = Math.PI * 0.5; // 轉正三角形面對前方
  naveGable.position.set(0, 1.85, 0); // 放置於正殿上方
  naveGable.scale.set(0.95, 1.0, 0.65); // 調整山牆高寬比例
  naveGable.castShadow = true; // 開啟陰影投射
  catGroup.add(naveGable); // 加入教堂群組

  const naveRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 2.26, 3), redRoofMat); // 建立正殿深酒紅斜屋頂面
  naveRoof.rotation.x = Math.PI * 0.5; // 轉正三角形
  naveRoof.position.set(0, 1.88, -0.02); // 略微往後露出正面米黃山牆緣
  naveRoof.scale.set(0.97, 1.0, 0.66); // 配合山牆比例
  catGroup.add(naveRoof); // 加入教堂群組

  addCathedralArch(catGroup, 0, 0.36, 1.11, 0.42, 0.68, woodDoorMat, trimMat); // 建立中央主拱形木大門
  [-0.62, 0.62].forEach((dx) => { // 建立正面左右兩側拱形木門與二樓哥德窗
    addCathedralArch(catGroup, dx, 0.28, 1.11, 0.26, 0.5, woodDoorMat, trimMat); // 兩側拱木門
    addCathedralArch(catGroup, dx, 1.02, 1.11, 0.26, 0.44, windowMat, trimMat); // 兩側哥德藍灰窗
  }); // 結束正面門窗迴圈
  addCathedralArch(catGroup, 0, 1.04, 1.11, 0.36, 0.46, windowMat, trimMat); // 建立正門上方雙聯拱窗

  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16), clockMat); // 建立正面金色圓形時鐘
  clockRim.rotation.x = Math.PI * 0.5; // 轉向正面
  clockRim.position.set(0, 1.62, 1.12); // 放置於山牆中央
  catGroup.add(clockRim); // 加入群組

  const clockHand = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.04), darkMetalMat); // 建立時鐘指針裝飾
  clockHand.position.set(0, 1.64, 1.15); // 貼於鐘面中央
  catGroup.add(clockHand); // 加入群組

  const centerTower = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.25, 0.76), creamMat); // 建立中央高聳方形鐘塔
  centerTower.position.set(0, 2.45, 0.58); // 矗立於正面山牆後方
  centerTower.castShadow = true; // 開啟陰影投射
  catGroup.add(centerTower); // 加入群組

  const centerBelt = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.84), trimMat); // 建立中央鐘塔頂緣出簷
  centerBelt.position.set(0, 3.08, 0.58); // 放置於塔頂
  catGroup.add(centerBelt); // 加入群組

  const centerSpire = new THREE.Mesh(new THREE.ConeGeometry(0.54, 1.55, 8), redRoofMat); // 建立中央深紅八角高尖塔頂
  centerSpire.position.set(0, 3.88, 0.58); // 放置於中央鐘塔上方
  centerSpire.castShadow = true; // 開啟陰影投射
  catGroup.add(centerSpire); // 加入群組

  const centerFinial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), clockMat); // 建立中央尖塔頂端金色飾球
  centerFinial.position.set(0, 4.68, 0.58); // 放置於最高點
  catGroup.add(centerFinial); // 加入群組

  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 1.8), creamMat); // 建立左側低矮側翼建築
  leftWing.position.set(-1.4, 0.55, 0.05); // 放置於正殿左側
  leftWing.castShadow = true; // 開啟陰影投射
  catGroup.add(leftWing); // 加入群組

  const leftWingRoof = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.18, 1.86), redRoofMat); // 建立左側翼樓深紅斜頂
  leftWingRoof.position.set(-1.4, 1.18, 0.05); // 放置於左側翼樓上方
  leftWingRoof.rotation.z = 0.15; // 微微向外傾斜排水
  catGroup.add(leftWingRoof); // 加入群組

  [-1.6, -1.2].forEach((lx) => { // 在左側翼樓加上木門與窗戶
    addCathedralArch(catGroup, lx, 0.25, 0.96, 0.22, 0.44, woodDoorMat, trimMat); // 左翼拱木門
    addCathedralArch(catGroup, lx, 0.76, 0.96, 0.18, 0.34, windowMat, trimMat); // 左翼二樓窗
  }); // 結束左翼門窗迴圈

  const leftTower = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.25, 0.72), creamMat); // 建立左後方高塔塔身
  leftTower.position.set(-1.35, 1.95, -0.45); // 立於左側翼樓後方
  leftTower.castShadow = true; // 開啟陰影投射
  catGroup.add(leftTower); // 加入群組

  addCathedralArch(catGroup, -1.35, 2.55, -0.08, 0.28, 0.48, windowMat, trimMat); // 左塔上層哥德窗
  addCathedralArch(catGroup, -1.35, 1.85, -0.08, 0.28, 0.48, windowMat, trimMat); // 左塔下層哥德窗

  const leftSpire = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.35, 8), redRoofMat); // 建立左塔深紅尖頂
  leftSpire.position.set(-1.35, 3.74, -0.45); // 放置於左塔上方
  leftSpire.castShadow = true; // 開啟陰影投射
  catGroup.add(leftSpire); // 加入群組

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.25, 1.8), creamMat); // 建立右側翼樓建築
  rightWing.position.set(1.45, 0.625, 0.1); // 放置於正殿右側
  rightWing.castShadow = true; // 開啟陰影投射
  catGroup.add(rightWing); // 加入群組

  const rightWingRoof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 1.86), redRoofMat); // 建立右側翼樓深紅屋頂
  rightWingRoof.position.set(1.45, 1.32, 0.1); // 放置於右側翼樓上方
  catGroup.add(rightWingRoof); // 加入群組

  [1.2, 1.7].forEach((rx) => { // 在右側翼樓加上拱門與百葉拱窗
    addCathedralArch(catGroup, rx, 0.26, 1.01, 0.22, 0.46, woodDoorMat, trimMat); // 右翼拱木門
    addCathedralArch(catGroup, rx, 0.85, 1.01, 0.2, 0.36, windowMat, trimMat); // 右翼二樓窗
  }); // 結束右翼門窗迴圈

  const rightTower = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 2.1, 8), creamMat); // 建立右後方八角形塔樓
  rightTower.position.set(1.38, 2.15, -0.45); // 立於右側翼樓後方
  rightTower.castShadow = true; // 開啟陰影投射
  catGroup.add(rightTower); // 加入群組

  addCathedralArch(catGroup, 1.38, 2.6, 0.0, 0.28, 0.44, windowMat, trimMat); // 右塔上層哥德窗
  addCathedralArch(catGroup, 1.38, 1.95, 0.0, 0.28, 0.44, windowMat, trimMat); // 右塔下層哥德窗

  const rightDome = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), redRoofMat); // 建立右塔深紅八角圓頂
  rightDome.position.set(1.38, 3.18, -0.45); // 放置於右塔上方
  rightDome.castShadow = true; // 開啟陰影投射
  catGroup.add(rightDome); // 加入群組

  const rightCupola = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.32, 8), clockMat); // 建立右塔圓頂上方金色小燈亭
  rightCupola.position.set(1.38, 3.76, -0.45); // 放置於圓頂上方
  catGroup.add(rightCupola); // 加入群組

  const rightOnionCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), redRoofMat); // 建立右塔頂端小洋蔥頭飾頂
  rightOnionCap.position.set(1.38, 3.98, -0.45); // 放置於小燈亭上方
  catGroup.add(rightOnionCap); // 加入群組

  catGroup.scale.set(1.18, 1.18, 1.18); // 適度放大教堂比例使氣勢宏偉
  catGroup.position.set(x, y, z); // 設定教堂在橘色平台上的座標
  catGroup.rotation.y = rotY; // 設定教堂朝向角度
  scene.add(catGroup); // 將教堂加入場景
  obstacles.push({ type: 'box', x: x, z: z, halfW: 2.45, halfD: 1.55, rotY: rotY }); // 登錄教堂矩形碰撞框
} // 結束 createCathedral 函式

// 依附圖石砌拱門吊鐘造型設計（雙石柱、石砌圓拱、斜瓦頂十字架與懸掛古銅大鐘）
function createBellArch(scene, x, y, z, rotY) { // 定義建立石砌拱門吊鐘的函式
  const bellGroup = new THREE.Group(); // 建立吊鐘拱門整體群組

  const stoneTex = createStoneWallTexture(); // 取得石磚砌紋貼圖
  const warmStoneMat = new THREE.MeshLambertMaterial({ color: 0xd6be96, map: stoneTex }); // 建立暖黃砂岩質感石砌材質
  const roofTileMat = new THREE.MeshLambertMaterial({ color: 0xa66b42, flatShading: true }); // 建立暖橘棕斜瓦屋頂材質
  const bronzeBellMat = new THREE.MeshLambertMaterial({ color: 0x454340, flatShading: true }); // 建立深鐵古銅大鐘材質
  const crossMat = new THREE.MeshLambertMaterial({ color: 0x6b5642 }); // 建立十字架深石木材質

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.72), warmStoneMat); // 建立底部寬石階基座
  plinth.position.set(0, 0.11, 0); // 放置於地面
  plinth.castShadow = true; // 開啟陰影投射
  plinth.receiveShadow = true; // 開啟陰影接收
  bellGroup.add(plinth); // 加入群組

  [-0.58, 0.58].forEach((px) => { // 建立左右兩根厚實的石砌方柱
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.25, 0.56), warmStoneMat); // 石砌支柱本體
    pillar.position.set(px, 0.845, 0); // 站立於基座上方
    pillar.castShadow = true; // 開啟陰影投射
    pillar.receiveShadow = true; // 開啟陰影接收
    bellGroup.add(pillar); // 加入群組

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.64), warmStoneMat); // 柱頭水平凸出石板
    cap.position.set(px, 1.48, 0); // 放置於支柱頂端
    bellGroup.add(cap); // 加入群組
  }); // 結束左右石柱迴圈

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.45, 0.56), warmStoneMat); // 建立拱門上方橫樑石牆
  lintel.position.set(0, 1.74, 0); // 架設於兩根石柱上方
  lintel.castShadow = true; // 開啟陰影投射
  bellGroup.add(lintel); // 加入群組

  const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 6, 12, Math.PI), warmStoneMat); // 建立石砌半圓拱券裝飾
  archRing.position.set(0, 1.45, 0.22); // 貼於拱門正面
  bellGroup.add(archRing); // 加入群組

  const gableRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.72, 3), roofTileMat); // 建立三角斜瓦屋頂
  gableRoof.rotation.x = Math.PI * 0.5; // 轉正三角形面對前方
  gableRoof.position.set(0, 2.25, 0); // 蓋在橫樑石牆上方
  gableRoof.scale.set(1.0, 1.0, 0.48); // 調整三角形屋頂坡度
  gableRoof.castShadow = true; // 開啟陰影投射
  bellGroup.add(gableRoof); // 加入群組

  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), crossMat); // 建立屋頂十字架垂直柱
  crossV.position.set(0, 2.72, 0); // 立於屋脊頂端
  crossV.castShadow = true; // 開啟陰影投射
  bellGroup.add(crossV); // 加入群組

  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.08), crossMat); // 建立屋頂十字架橫樑
  crossH.position.set(0, 2.78, 0); // 交叉於垂直柱上方
  bellGroup.add(crossH); // 加入群組

  const bellBeam = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.08), crossMat); // 建立拱門內懸掛大鐘的橫桿
  bellBeam.position.set(0, 1.42, 0); // 橫跨兩側石柱之間
  bellGroup.add(bellBeam); // 加入群組

  const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.36, 12), bronzeBellMat); // 建立上窄下寬的古銅大鐘鐘體
  bellBody.position.set(0, 1.16, 0); // 懸掛於橫桿下方
  bellBody.castShadow = true; // 開啟陰影投射
  bellGroup.add(bellBody); // 加入群組

  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 16), bronzeBellMat); // 建立鐘口加厚邊緣
  bellRim.rotation.x = Math.PI * 0.5; // 水平擺放
  bellRim.position.set(0, 0.98, 0); // 放置於鐘體最下緣
  bellGroup.add(bellRim); // 加入群組

  const bellClapper = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.16, 8), bronzeBellMat); // 建立鐘底內垂小鐘錘
  bellClapper.position.set(0, 0.88, 0); // 垂掛於大鐘正下方
  bellGroup.add(bellClapper); // 加入群組

  bellGroup.scale.set(0.95, 0.95, 0.95); // 微調石砌鐘樓尺寸比例
  bellGroup.position.set(x, y, z); // 設定石砌吊鐘在橘色平台上的位置
  bellGroup.rotation.y = rotY; // 設定朝向角度
  scene.add(bellGroup); // 將石砌吊鐘加入場景
  obstacles.push({ type: 'box', x: x, z: z, halfW: 0.95, halfD: 0.5, rotY: rotY }); // 登錄石砌吊鐘矩形碰撞框
} // 結束 createBellArch 函式


// 依附圖藍白歐式宮廷長裙風格建立靜止揮手公主（腳下附帶半透明淺藍底圓與藍色外框線）
function createPrincess(scene, x, y, z, rotY) { // 定義建立城堡前公主角色的函式
  const princessGroup = new THREE.Group(); // 建立公主整體群組

  const circleFillGeo = new THREE.CircleGeometry(0.85, 32); // 建立角色下方的淺藍色圓形底盤幾何體
  const circleFillMat = new THREE.MeshBasicMaterial({ // 建立半透明淺藍色材質
    color: 0x87cefa, // 設定為淺藍色
    transparent: true, // 開啟透明度支援
    opacity: 0.5, // 設定透明度為 50%
    side: THREE.DoubleSide // 雙面可見
  }); // 結束淺藍圓形材質設定
  const circleFill = new THREE.Mesh(circleFillGeo, circleFillMat); // 建立淺藍圓形網格
  circleFill.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleFill.position.y = 0.015; // 略高於平台表面避免閃爍
  princessGroup.add(circleFill); // 將淺藍圓形加入公主群組

  const circleBorderGeo = new THREE.RingGeometry(0.82, 0.9, 32); // 建立藍色外框線圓環幾何體
  const circleBorderMat = new THREE.MeshBasicMaterial({ // 建立藍色框線材質
    color: 0x1e6fd9, // 設定為鮮明藍色框線
    side: THREE.DoubleSide // 雙面可見
  }); // 結束藍色框線材質設定
  const circleBorder = new THREE.Mesh(circleBorderGeo, circleBorderMat); // 建立藍色框線網格
  circleBorder.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleBorder.position.y = 0.02; // 略高於淺藍底圓顯示清晰框線
  princessGroup.add(circleBorder); // 將藍色框線加入公主群組

  const blueDressMat = new THREE.MeshLambertMaterial({ color: 0x5c7f99, flatShading: true }); // 建立附圖灰藍色宮廷禮服材質
  const whiteLaceMat = new THREE.MeshLambertMaterial({ color: 0xf7f3e8, flatShading: true }); // 建立米白色荷葉邊內裙材質
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xffd3b4 }); // 建立柔和皮膚材質
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x3b261d }); // 建立深咖啡色頭髮材質
  const bonnetMat = new THREE.MeshLambertMaterial({ color: 0xe6c7a8 }); // 建立米杏色蕾絲頭飾材質
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 }); // 建立黑亮眼睛材質

  const innerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.52, 0.72, 14), whiteLaceMat); // 建立白色澎澎長裙基底
  innerSkirt.position.y = 0.38; // 設定長裙高度中心
  innerSkirt.castShadow = true; // 開啟陰影投射
  innerSkirt.receiveShadow = true; // 開啟陰影接收
  princessGroup.add(innerSkirt); // 加入公主群組

  [0.18, 0.34, 0.5].forEach((ry, idx) => { // 在白色長裙上加上三層立體荷葉邊波浪裙襬
    const ruffle = new THREE.Mesh(new THREE.TorusGeometry(0.46 - idx * 0.1, 0.045, 6, 16), whiteLaceMat); // 建立白色蕾絲荷葉環
    ruffle.rotation.x = Math.PI * 0.5; // 水平環繞長裙
    ruffle.position.y = ry; // 設定各層高度
    princessGroup.add(ruffle); // 加入公主群組
  }); // 結束荷葉邊迴圈

  const outerBlueSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.49, 0.66, 14, 1, false, Math.PI * 0.2, Math.PI * 1.6), blueDressMat); // 建立藍白雙色開襟外層長裙（正面露出白內裙）
  outerBlueSkirt.position.y = 0.4; // 設定外層藍裙高度
  outerBlueSkirt.castShadow = true; // 開啟陰影投射
  princessGroup.add(outerBlueSkirt); // 加入公主群組

  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.34, 10), blueDressMat); // 建立藍色馬甲上衣
  bodice.position.y = 0.86; // 放置於長裙上方
  bodice.castShadow = true; // 開啟陰影投射
  princessGroup.add(bodice); // 加入公主群組

  const chestLace = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.06), whiteLaceMat); // 建立胸前白色蕾絲蝴蝶結飾片
  chestLace.position.set(0, 0.87, 0.12); // 貼於胸前正中央
  princessGroup.add(chestLace); // 加入公主群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skinMat); // 建立公主圓潤頭部
  head.position.y = 1.24; // 設定頭部高度
  head.castShadow = true; // 開啟陰影投射
  princessGroup.add(head); // 加入公主群組

  [-0.075, 0.075].forEach((ex) => { // 加上左右可愛黑眼睛
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat); // 建立眼睛圓球
    eye.position.set(ex, 1.24, 0.205); // 貼於臉部前方
    princessGroup.add(eye); // 加入公主群組
  }); // 結束眼睛迴圈

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat); // 建立深棕頭髮
  hair.position.y = 1.25; // 覆蓋頭頂與後腦
  hair.rotation.x = -0.35; // 向後傾露出臉部
  princessGroup.add(hair); // 加入公主群組

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), hairMat); // 建立後方優雅髮髻
  bun.position.set(0, 1.22, -0.22); // 放置於後腦
  princessGroup.add(bun); // 加入公主群組

  const bonnet = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16, Math.PI), bonnetMat); // 建立米杏色蕾絲宮廷頭箍帽飾
  bonnet.position.set(0, 1.33, 0.03); // 戴在頭頂上方
  princessGroup.add(bonnet); // 加入公主群組

  const leftArmJoint = new THREE.Group(); // 建立左肩關節群組（自然垂放優雅姿勢）
  leftArmJoint.position.set(-0.17, 0.98, 0); // 設定左肩位置
  leftArmJoint.rotation.z = 0.28; // 微向外張開提裙姿勢
  princessGroup.add(leftArmJoint); // 加入公主群組

  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.22, 8), blueDressMat); // 建立藍色喇叭袖
  leftSleeve.position.y = -0.1; // 掛在左肩下
  leftArmJoint.add(leftSleeve); // 加入左肩關節

  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.08, 8), whiteLaceMat); // 建立白色蕾絲袖口
  leftCuff.position.y = -0.22; // 接在喇叭袖下方
  leftArmJoint.add(leftCuff); // 加入左肩關節

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat); // 建立左手小手
  leftHand.position.y = -0.28; // 接在袖口下方
  leftArmJoint.add(leftHand); // 加入左肩關節

  const rightArmJoint = new THREE.Group(); // 建立右肩關節群組（用於持續高舉揮手動畫）
  rightArmJoint.position.set(0.17, 0.98, 0); // 設定右肩位置
  princessGroup.add(rightArmJoint); // 加入公主群組

  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.22, 8), blueDressMat); // 建立右側藍色喇叭袖
  rightSleeve.position.y = -0.1; // 掛在右肩下
  rightArmJoint.add(rightSleeve); // 加入右肩關節

  const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.08, 8), whiteLaceMat); // 建立右側白色蕾絲袖口
  rightCuff.position.y = -0.22; // 接在喇叭袖下方
  rightArmJoint.add(rightCuff); // 加入右肩關節

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat); // 建立右手小手
  rightHand.position.y = -0.28; // 接在袖口下方
  rightArmJoint.add(rightHand); // 加入右肩關節

  princessGroup.userData.rightArmJoint = rightArmJoint; // 儲存右肩關節參考供揮手動畫使用
  princessGroup.userData.circleFill = circleFill; // 儲存腳下底圓網格以便答對時變綠
  princessGroup.userData.circleBorder = circleBorder; // 儲存腳下外框網格以便答對時變綠
  princessGroup.position.set(x, y, z); // 設定公主站在城堡前方的座標
  princessGroup.rotation.y = rotY; // 設定公主朝向角度
  scene.add(princessGroup); // 將公主加入場景
  wavingPrincess = princessGroup; // 記錄至全域變數供每幀揮手動畫更新
  obstacles.push({ type: 'circle', x: x, z: z, r: 0.55 }); // 登錄公主圓形碰撞半徑
} // 結束 createPrincess 函式


// 依附圖紅白祭袍風格建立橘色平台靜止揮手神父（腳下附帶半透明淺咖啡色底圓與咖啡色外框線）
function createPriest(scene, x, y, z, rotY) { // 定義建立神父角色的函式
  const priestGroup = new THREE.Group(); // 建立神父整體群組

  const circleFillGeo = new THREE.CircleGeometry(0.85, 32); // 建立角色下方的淺藍色圓形底盤幾何體
  const circleFillMat = new THREE.MeshBasicMaterial({ // 建立半透明淺藍色材質
    color: 0x87cefa, // 設定為淺藍色
    transparent: true, // 開啟透明度支援
    opacity: 0.5, // 設定透明度為 50%
    side: THREE.DoubleSide // 雙面可見
  }); // 結束淺藍色材質設定
  const circleFill = new THREE.Mesh(circleFillGeo, circleFillMat); // 建立淺藍圓形網格
  circleFill.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleFill.position.y = 0.015; // 略高於平台表面避免閃爍
  priestGroup.add(circleFill); // 將淺藍圓形加入神父群組

  const circleBorderGeo = new THREE.RingGeometry(0.82, 0.9, 32); // 建立藍色外框線圓環幾何體
  const circleBorderMat = new THREE.MeshBasicMaterial({ // 建立藍色框線材質
    color: 0x1e6fd9, // 設定為鮮明藍色框線
    side: THREE.DoubleSide // 雙面可見
  }); // 結束藍色框線材質設定
  const circleBorder = new THREE.Mesh(circleBorderGeo, circleBorderMat); // 建立藍色框線網格
  circleBorder.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleBorder.position.y = 0.02; // 略高於淺藍底圓顯示清晰框線
  priestGroup.add(circleBorder); // 將藍色框線加入神父群組

  const whiteRobeMat = new THREE.MeshLambertMaterial({ color: 0xf7f3e8, flatShading: true }); // 建立白色長袍材質
  const redStoleMat = new THREE.MeshLambertMaterial({ color: 0xa62c2b, flatShading: true }); // 建立紅色聖帶與滾邊材質
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xd4af37 }); // 建立金色十字架與飾邊材質
  const beltMat = new THREE.MeshLambertMaterial({ color: 0x6b4423 }); // 建立咖啡色腰帶材質
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xffd3b4 }); // 建立皮膚材質
  const blondeHairMat = new THREE.MeshLambertMaterial({ color: 0xf0c24b }); // 建立金黃色頭髮材質
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0x3b2a22 }); // 建立深棕色皮鞋材質
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 }); // 建立黑眼睛材質

  const robeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.72, 12), whiteRobeMat); // 建立白色長袍下半身裙襬
  robeSkirt.position.y = 0.38; // 設定長袍下襬高度中心
  robeSkirt.castShadow = true; // 開啟陰影投射
  robeSkirt.receiveShadow = true; // 開啟陰影接收
  priestGroup.add(robeSkirt); // 加入神父群組

  const redHem = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 6, 16), redStoleMat); // 建立長袍底部紅色滾邊
  redHem.rotation.x = Math.PI * 0.5; // 水平環繞袍底
  redHem.position.y = 0.05; // 貼於袍襬最下緣
  priestGroup.add(redHem); // 加入神父群組

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.36, 10), whiteRobeMat); // 建立白色長袍上半身
  torso.position.y = 0.88; // 設定上半身高度
  torso.castShadow = true; // 開啟陰影投射
  priestGroup.add(torso); // 加入神父群組

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 6, 14), beltMat); // 建立咖啡色腰帶
  belt.rotation.x = Math.PI * 0.5; // 水平環繞腰間
  belt.position.y = 0.72; // 設定腰帶高度
  priestGroup.add(belt); // 加入神父群組

  [-0.08, 0.08].forEach((sx) => { // 建立胸前垂掛至裙襬的雙條紅色聖帶
    const stole = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.84, 0.04), redStoleMat); // 紅色直條聖帶
    stole.position.set(sx, 0.62, 0.17); // 垂掛於胸前至膝蓋
    stole.rotation.x = -0.14; // 順著下寬長袍微微前傾
    priestGroup.add(stole); // 加入神父群組
  }); // 結束紅色聖帶迴圈

  const chestCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), goldMat); // 建立胸前金色十字架直條
  chestCrossV.position.set(0, 0.9, 0.18); // 掛在胸前正中央
  priestGroup.add(chestCrossV); // 加入神父群組

  const chestCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.03), goldMat); // 建立胸前金色十字架橫條
  chestCrossH.position.set(0, 0.92, 0.18); // 交叉於直條上方
  priestGroup.add(chestCrossH); // 加入神父群組

  [-0.1, 0.1].forEach((fx) => { // 加上露出袍底的深棕色雙腳皮鞋
    const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), shoeMat); // 建立圓頭皮鞋
    shoe.scale.set(0.9, 0.6, 1.3); // 壓扁拉長成鞋型
    shoe.position.set(fx, 0.035, 0.08); // 放置於地面
    priestGroup.add(shoe); // 加入神父群組
  }); // 結束皮鞋迴圈

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat); // 建立神父頭部
  head.position.y = 1.24; // 設定頭部高度
  head.castShadow = true; // 開啟陰影投射
  priestGroup.add(head); // 加入神父群組

  [-0.07, 0.07].forEach((ex) => { // 加上左右雙眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat); // 建立眼睛圓球
    eye.position.set(ex, 1.25, 0.195); // 貼於臉部前方
    priestGroup.add(eye); // 加入神父群組
  }); // 結束雙眼迴圈

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), blondeHairMat); // 建立金黃色頭髮
  hair.position.y = 1.26; // 覆蓋頭頂與後腦
  hair.rotation.x = -0.35; // 向後傾露出額頭
  priestGroup.add(hair); // 加入神父群組

  const leftArmJoint = new THREE.Group(); // 建立左肩關節群組（自然微張下垂）
  leftArmJoint.position.set(-0.2, 0.98, 0); // 設定左肩座標
  leftArmJoint.rotation.z = 0.25; // 微向外張開
  priestGroup.add(leftArmJoint); // 加入神父群組

  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.28, 8), whiteRobeMat); // 建立左側白色寬大祭袍袖
  leftSleeve.position.y = -0.14; // 掛在左肩下
  leftArmJoint.add(leftSleeve); // 加入左肩關節

  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.06, 8), redStoleMat); // 建立左側紅色袖口滾邊
  leftCuff.position.y = -0.28; // 接在袖子末端
  leftArmJoint.add(leftCuff); // 加入左肩關節

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat); // 建立左手
  leftHand.position.y = -0.33; // 接在袖口下方
  leftArmJoint.add(leftHand); // 加入左肩關節

  const rightArmJoint = new THREE.Group(); // 建立右肩關節群組（用於持續高舉揮手動畫）
  rightArmJoint.position.set(0.2, 0.98, 0); // 設定右肩座標
  priestGroup.add(rightArmJoint); // 加入神父群組

  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.28, 8), whiteRobeMat); // 建立右側白色寬大祭袍袖
  rightSleeve.position.y = -0.14; // 掛在右肩下
  rightArmJoint.add(rightSleeve); // 加入右肩關節

  const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.06, 8), redStoleMat); // 建立右側紅色袖口滾邊
  rightCuff.position.y = -0.28; // 接在袖子末端
  rightArmJoint.add(rightCuff); // 加入右肩關節

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat); // 建立右手
  rightHand.position.y = -0.33; // 接在袖口下方
  rightArmJoint.add(rightHand); // 加入右肩關節

  priestGroup.userData.rightArmJoint = rightArmJoint; // 儲存右肩關節參考供揮手動畫使用
  priestGroup.userData.circleFill = circleFill; // 儲存腳下底圓網格以便答對時變綠
  priestGroup.userData.circleBorder = circleBorder; // 儲存腳下外框網格以便答對時變綠
  priestGroup.position.set(x, y, z); // 設定神父站在橘色平台上的座標
  priestGroup.rotation.y = rotY; // 設定神父朝向角度
  scene.add(priestGroup); // 將神父加入場景
  wavingPriest = priestGroup; // 記錄至全域變數供每幀揮手動畫更新
  obstacles.push({ type: 'circle', x: x, z: z, r: 0.55 }); // 登錄神父圓形碰撞半徑
} // 結束 createPriest 函式


// 依附圖藍衣卡其褲靴子造型建立綠色平台靜止揮手小男孩（腳下附帶半透明淺藍底圓與藍色外框線）
function createBoy(scene, x, y, z, rotY) { // 定義建立小男孩角色的函式
  const boyGroup = new THREE.Group(); // 建立小男孩整體群組

  const circleFillGeo = new THREE.CircleGeometry(0.85, 32); // 建立角色下方的淺藍色圓形底盤幾何體
  const circleFillMat = new THREE.MeshBasicMaterial({ // 建立半透明淺藍色材質
    color: 0x87cefa, // 設定為淺藍色
    transparent: true, // 開啟透明度支援
    opacity: 0.5, // 設定透明度為 50%
    side: THREE.DoubleSide // 雙面可見
  }); // 結束淺藍色材質設定
  const circleFill = new THREE.Mesh(circleFillGeo, circleFillMat); // 建立淺藍圓形網格
  circleFill.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleFill.position.y = 0.015; // 略高於平台表面避免閃爍
  boyGroup.add(circleFill); // 將淺藍圓形加入小男孩群組

  const circleBorderGeo = new THREE.RingGeometry(0.82, 0.9, 32); // 建立藍色外框線圓環幾何體
  const circleBorderMat = new THREE.MeshBasicMaterial({ // 建立藍色框線材質
    color: 0x1e6fd9, // 設定為鮮明藍色框線
    side: THREE.DoubleSide // 雙面可見
  }); // 結束藍色框線材質設定
  const circleBorder = new THREE.Mesh(circleBorderGeo, circleBorderMat); // 建立藍色框線網格
  circleBorder.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleBorder.position.y = 0.02; // 略高於淺藍底圓顯示清晰框線
  boyGroup.add(circleBorder); // 將藍色框線加入小男孩群組

  const tunicMat = new THREE.MeshLambertMaterial({ color: 0x2c4d75, flatShading: true }); // 建立附圖深藍色短袖上衣材質
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xd9d2c5 }); // 建立袖口與領口米白色滾邊材質
  const khakiMat = new THREE.MeshLambertMaterial({ color: 0xb8ab93, flatShading: true }); // 建立卡其色長褲材質
  const bootMat = new THREE.MeshLambertMaterial({ color: 0x6b4423, flatShading: true }); // 建立咖啡色皮靴與腰帶材質
  const buckleMat = new THREE.MeshLambertMaterial({ color: 0x9aa3ad }); // 建立銀灰色腰帶扣環材質
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xffd3b4 }); // 建立皮膚材質
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x4d3324, flatShading: true }); // 建立深棕色短髮材質
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 }); // 建立黑眼睛材質

  [-0.1, 0.1].forEach((lx) => { // 建立左右雙腳：卡其色褲管與咖啡色靴子
    const pantLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 8), khakiMat); // 卡其色褲管
    pantLeg.position.set(lx, 0.36, 0); // 設定褲管高度
    pantLeg.castShadow = true; // 開啟陰影投射
    boyGroup.add(pantLeg); // 加入小男孩群組

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.22, 8), bootMat); // 咖啡色靴筒
    bootShaft.position.set(lx, 0.14, 0); // 接在褲管下方
    bootShaft.castShadow = true; // 開啟陰影投射
    boyGroup.add(bootShaft); // 加入小男孩群組

    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.18), bootMat); // 靴子鞋頭
    bootFoot.position.set(lx, 0.035, 0.03); // 貼齊地面
    boyGroup.add(bootFoot); // 加入小男孩群組
  }); // 結束雙腳建立迴圈

  const tunicLower = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, 0.2, 10), tunicMat); // 建立藍色上衣下襬
  tunicLower.position.y = 0.56; // 覆蓋於腰際下方
  tunicLower.castShadow = true; // 開啟陰影投射
  boyGroup.add(tunicLower); // 加入小男孩群組

  const tunicBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.3, 10), tunicMat); // 建立藍色上衣上半身
  tunicBody.position.y = 0.8; // 設定上半身高度
  tunicBody.castShadow = true; // 開啟陰影投射
  boyGroup.add(tunicBody); // 加入小男孩群組

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.055, 10), bootMat); // 建立咖啡色腰帶
  belt.position.y = 0.66; // 繫於腰間
  boyGroup.add(belt); // 加入小男孩群組

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.065, 0.04), buckleMat); // 建立銀色腰帶扣環
  buckle.position.set(0, 0.66, 0.16); // 貼於腰帶正前方
  boyGroup.add(buckle); // 加入小男孩群組

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.04, 8), trimMat); // 建立米白色領口滾邊
  collar.position.y = 0.95; // 環繞於領口
  boyGroup.add(collar); // 加入小男孩群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skinMat); // 建立小男孩頭部
  head.position.y = 1.15; // 設定頭部高度
  head.castShadow = true; // 開啟陰影投射
  boyGroup.add(head); // 加入小男孩群組

  [-0.07, 0.07].forEach((ex) => { // 加上左右雙眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeMat); // 建立眼睛圓球
    eye.position.set(ex, 1.15, 0.185); // 貼於臉部前方
    boyGroup.add(eye); // 加入小男孩群組
  }); // 結束雙眼迴圈

  const hairBase = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat); // 建立棕色短髮基底
  hairBase.position.y = 1.17; // 覆蓋頭頂與後腦
  hairBase.rotation.x = -0.3; // 向後傾露出臉部
  boyGroup.add(hairBase); // 加入小男孩群組

  [-0.09, 0, 0.09].forEach((hx, idx) => { // 加上前額與頭頂微翹的少年短髮層次
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 5), hairMat); // 髮束尖角
    tuft.position.set(hx, 1.32 - Math.abs(idx - 1) * 0.04, 0.08); // 排列於前額上方
    tuft.rotation.x = 0.5; // 向前微微垂下當作瀏海
    boyGroup.add(tuft); // 加入小男孩群組
  }); // 結束短髮瀏海迴圈

  const leftArmJoint = new THREE.Group(); // 建立左肩關節群組（自然垂放）
  leftArmJoint.position.set(-0.18, 0.9, 0); // 設定左肩座標
  leftArmJoint.rotation.z = 0.22; // 微向外自然垂放
  boyGroup.add(leftArmJoint); // 加入小男孩群組

  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.14, 8), tunicMat); // 左側藍色短袖
  leftSleeve.position.y = -0.07; // 掛在左肩下
  leftArmJoint.add(leftSleeve); // 加入左肩關節

  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 8), trimMat); // 左袖口米白捲邊
  leftCuff.position.y = -0.14; // 接在短袖末端
  leftArmJoint.add(leftCuff); // 加入左肩關節

  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.16, 8), skinMat); // 左前臂
  leftArm.position.y = -0.22; // 接在袖口下方
  leftArmJoint.add(leftArm); // 加入左肩關節

  const rightArmJoint = new THREE.Group(); // 建立右肩關節群組（用於持續高舉揮手動畫）
  rightArmJoint.position.set(0.18, 0.9, 0); // 設定右肩座標
  boyGroup.add(rightArmJoint); // 加入小男孩群組

  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.06, 0.14, 8), tunicMat); // 右側藍色短袖
  rightSleeve.position.y = -0.07; // 掛在右肩下
  rightArmJoint.add(rightSleeve); // 加入右肩關節

  const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.03, 8), trimMat); // 右袖口米白捲邊
  rightCuff.position.y = -0.14; // 接在短袖末端
  rightArmJoint.add(rightCuff); // 加入右肩關節

  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.16, 8), skinMat); // 右前臂
  rightArm.position.y = -0.22; // 接在袖口下方
  rightArmJoint.add(rightArm); // 加入右肩關節

  boyGroup.userData.rightArmJoint = rightArmJoint; // 儲存右肩關節參考供揮手動畫使用
  boyGroup.userData.circleFill = circleFill; // 儲存腳下底圓網格以便答對時變綠
  boyGroup.userData.circleBorder = circleBorder; // 儲存腳下外框網格以便答對時變綠
  boyGroup.position.set(x, y, z); // 設定小男孩站在綠色平台上的座標
  boyGroup.rotation.y = rotY; // 設定小男孩朝向角度
  scene.add(boyGroup); // 將小男孩加入場景
  wavingBoy = boyGroup; // 記錄至全域變數供每幀揮手動畫更新
  obstacles.push({ type: 'circle', x: x, z: z, r: 0.55 }); // 登錄小男孩圓形碰撞半徑
} // 結束 createBoy 函式


// 依附圖灰色石砌地下城風格建立第 4 塊平台（石磚圍牆、雙塔要塞階梯、木柵牢房、石井與火把）
function createDungeonPlatform(scene, px, py, pz) { // 定義建立灰色地下城場景的函式
  const dGroup = new THREE.Group(); // 建立地下城整體群組
  const stoneTex = createStoneWallTexture(); // 取得石磚紋理貼圖
  const greyStoneMat = new THREE.MeshLambertMaterial({ color: 0x8d9196, map: stoneTex }); // 建立灰色地下城石牆材質
  const darkStoneMat = new THREE.MeshLambertMaterial({ color: 0x62666d, flatShading: true }); // 建立深灰底座與石井材質
  const woodBarMat = new THREE.MeshLambertMaterial({ color: 0x6b4828, flatShading: true }); // 建立木柵牢房與木桶材質
  const torchMat = new THREE.MeshBasicMaterial({ color: 0xff9f1c }); // 建立發光火把火焰材質

  const wallSegments = [ // 定義地下城外圍與內部迷宮石牆（保留北側與東側橋口通行）
    { x: -3.2, z: -5.2, w: 3.6, h: 1.0, d: 0.45 }, // 北側左段外牆
    { x: 3.2, z: -5.2, w: 3.6, h: 1.0, d: 0.45 }, // 北側右段外牆
    { x: 0, z: 5.2, w: 10.6, h: 1.0, d: 0.45 }, // 南側完整外牆
    { x: -5.2, z: 0, w: 0.45, h: 1.0, d: 10.4 }, // 西側完整外牆
    { x: 5.2, z: -3.2, w: 0.45, h: 1.0, d: 3.6 }, // 東側上段外牆
    { x: 5.2, z: 3.2, w: 0.45, h: 1.0, d: 3.6 }, // 東側下段外牆
    { x: -2.2, z: -1.4, w: 2.8, h: 0.85, d: 0.4 }, // 內部隔間石牆 1
    { x: 1.8, z: -1.8, w: 0.4, h: 0.85, d: 2.6 } // 內部隔間石牆 2
  ]; // 結束石牆定義陣列

  wallSegments.forEach((ws) => { // 逐一建立地下城石牆並登錄碰撞框
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ws.w, ws.h, ws.d), greyStoneMat); // 建立石牆方塊
    wall.position.set(ws.x, ws.h * 0.5, ws.z); // 放置於平台表面
    wall.castShadow = true; // 開啟陰影投射
    wall.receiveShadow = true; // 開啟陰影接收
    dGroup.add(wall); // 加入地下城群組
    obstacles.push({ type: 'box', x: px + ws.x, z: pz + ws.z, halfW: ws.w * 0.5, halfD: ws.d * 0.5, rotY: 0 }); // 登錄石牆碰撞框
  }); // 結束石牆建立迴圈

  const keepBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.55, 2.8), greyStoneMat); // 建立地下城左後方高台要塞
  keepBase.position.set(-3.4, 0.775, 3.5); // 放置於西南角落
  keepBase.castShadow = true; // 開啟陰影投射
  keepBase.receiveShadow = true; // 開啟陰影接收
  dGroup.add(keepBase); // 加入群組
  obstacles.push({ type: 'box', x: px - 3.4, z: pz + 3.5, halfW: 1.6, halfD: 1.4, rotY: 0 }); // 登錄要塞碰撞框

  [-4.4, -2.4].forEach((tx) => { // 在高台要塞前方立起雙座圓形石塔
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 2.25, 10), greyStoneMat); // 圓形石塔身
    tower.position.set(tx, 1.125, 2.0); // 放置於要塞前緣
    tower.castShadow = true; // 開啟陰影投射
    dGroup.add(tower); // 加入群組
    obstacles.push({ type: 'circle', x: px + tx, z: pz + 2.0, r: 0.52 }); // 登錄石塔碰撞圓
  }); // 結束雙石塔迴圈

  for (let s = 0; s < 5; s++) { // 在雙塔之間建立五階石階梯
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.35), darkStoneMat); // 單階石梯
    step.position.set(-3.4, 0.125 + s * 0.25, 1.1 + s * 0.3); // 逐階升高
    dGroup.add(step); // 加入群組
  } // 結束石梯迴圈

  const cageGroup = new THREE.Group(); // 建立附圖左下角特色的木柵欄牢房區
  const cagePosts = [ // 定義木柵欄四個角落柱子座標
    [-1.1, -0.9], [1.1, -0.9], [-1.1, 0.9], [1.1, 0.9]
  ]; // 結束角柱陣列
  cagePosts.forEach(([cx, cz]) => { // 建立牢房木角柱
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 6), woodBarMat); // 木柱
    post.position.set(cx, 0.475, cz); // 立於地面
    cageGroup.add(post); // 加入牢房群組
  }); // 結束角柱迴圈
  for (let b = -0.8; b <= 0.8; b += 0.32) { // 建立密集木柵欄直條
    const barF = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), woodBarMat); // 前方柵欄條
    barF.position.set(b, 0.425, 0.9); // 放置於前側
    cageGroup.add(barF); // 加入群組
    const barS = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), woodBarMat); // 側面柵欄條
    barS.position.set(1.1, 0.425, b * 0.8); // 放置於右側
    cageGroup.add(barS); // 加入群組
  } // 結束木柵欄迴圈
  cageGroup.position.set(2.8, 0, 3.0); // 放置於地下城東南方角落
  dGroup.add(cageGroup); // 加入地下城群組
  obstacles.push({ type: 'box', x: px + 2.8, z: pz + 3.0, halfW: 1.15, halfD: 0.95, rotY: 0 }); // 登錄木柵牢房碰撞框

  const wellOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.48, 10), darkStoneMat); // 建立石砌水井外圈
  wellOuter.position.set(1.4, 0.24, 0.8); // 放置於地下城中庭
  wellOuter.castShadow = true; // 開啟陰影投射
  dGroup.add(wellOuter); // 加入群組
  obstacles.push({ type: 'circle', x: px + 1.4, z: pz + 0.8, r: 0.6 }); // 登錄水井碰撞圓

  [[-4.9, -2.5], [-4.9, 2.5], [0, 4.9], [4.9, -2.5]].forEach(([fx, fz]) => { // 在石牆邊緣點亮橘色地下城火把
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 6), torchMat); // 火把橘色火焰
    flame.position.set(fx, 1.15, fz); // 插於石牆頂緣
    dGroup.add(flame); // 加入群組
  }); // 結束牆邊火把迴圈

  [ // 在地下城平台內增加 3 個附帶真實點光源的照明火把座
    { x: -1.4, z: -3.2 }, // 照明火把 1：北側入口旁
    { x: 3.4, z: -0.6 }, // 照明火把 2：東側通道旁
    { x: -0.8, z: 2.2 } // 照明火把 3：中庭石井旁
  ].forEach((pt) => { // 逐一建立 3 座照明火把柱與暖橘色點光源
    const torchStick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 6), woodBarMat); // 火把木柱
    torchStick.position.set(pt.x, 0.575, pt.z); // 立於平台地面
    torchStick.castShadow = true; // 開啟陰影投射
    dGroup.add(torchStick); // 加入群組

    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.14, 6), darkStoneMat); // 火把頂端鐵盆
    brazier.position.set(pt.x, 1.18, pt.z); // 放置於木柱頂端
    dGroup.add(brazier); // 加入群組

    const fireCone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 6), torchMat); // 火把跳動火焰
    fireCone.position.set(pt.x, 1.36, pt.z); // 放置於鐵盆上方
    dGroup.add(fireCone); // 加入群組

    const torchLight = new THREE.PointLight(0xff9f43, 0.95, 11); // 建立暖橘色點光源照亮地下城石牆與地面
    torchLight.position.set(pt.x, 1.48, pt.z); // 放置於火焰位置
    dGroup.add(torchLight); // 將光源加入群組

    obstacles.push({ type: 'circle', x: px + pt.x, z: pz + pt.z, r: 0.25 }); // 登錄火把柱碰撞半徑
  }); // 結束 3 座照明火把迴圈

  [ // 在地下城內增加幾個破碎的古代石柱與倒落石塊
    { x: -3.6, z: -2.4, h: 1.05, tilt: 0.14 }, // 破碎石柱 1：西北側斷柱
    { x: 0.4, z: -3.6, h: 0.72, tilt: -0.18 }, // 破碎石柱 2：東北側半截斷柱
    { x: -1.6, z: 3.6, h: 1.25, tilt: 0.1 }, // 破碎石柱 3：南側較高斷柱
    { x: 3.6, z: 1.2, h: 0.65, tilt: 0.22 } // 破碎石柱 4：東側矮斷柱
  ].forEach((bp) => { // 逐一建立破碎石柱與散落斷柱石塊
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), darkStoneMat); // 方形石柱底座
    base.position.set(bp.x, 0.08, bp.z); // 貼齊地面
    base.castShadow = true; // 開啟陰影投射
    dGroup.add(base); // 加入群組

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, bp.h, 8), greyStoneMat); // 斷裂的圓形石柱身
    shaft.position.set(bp.x, 0.16 + bp.h * 0.5, bp.z); // 立於底座上方
    shaft.rotation.z = bp.tilt; // 微微傾斜展現殘破感
    shaft.castShadow = true; // 開啟陰影投射
    dGroup.add(shaft); // 加入群組

    const jagged = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 5), darkStoneMat); // 柱頂參差不齊的碎裂斜面
    jagged.position.set(bp.x - bp.tilt * 0.4, 0.16 + bp.h + 0.05, bp.z); // 蓋於斷柱頂端
    jagged.rotation.set(0.3, Math.random() * 2, bp.tilt); // 斜切表現破損效果
    dGroup.add(jagged); // 加入群組

    const fallenDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.45, 8), greyStoneMat); // 倒落在旁的斷裂石柱節
    fallenDrum.rotation.z = Math.PI * 0.5; // 橫倒於地面
    fallenDrum.rotation.y = bp.x; // 隨機朝向
    fallenDrum.position.set(bp.x + 0.55, 0.19, bp.z + 0.35); // 靠在石柱旁
    fallenDrum.castShadow = true; // 開啟陰影投射
    dGroup.add(fallenDrum); // 加入群組

    obstacles.push({ type: 'circle', x: px + bp.x, z: pz + bp.z, r: 0.42 }); // 登錄破碎石柱碰撞半徑
  }); // 結束破碎石柱迴圈

  dGroup.position.set(px, py, pz); // 設定地下城位於第 4 塊平台座標
  scene.add(dGroup); // 將灰色地下城加入場景
} // 結束 createDungeonPlatform 函式

// 輔助函式：用多個不同大小的白色球體組合成蓬鬆立體白雲
function createCloudCluster(scale = 1.0) { // 定義建立球體組合白雲的函式
  const cloud = new THREE.Group(); // 建立白雲群組
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }); // 建立純淨雪白色雲朵材質
  const puffSpecs = [ // 定義 5 顆大小錯落的白色球體位置與半徑
    { x: 0.0, y: 0.0, z: 0.0, r: 0.52 }, // 中央主雲球
    { x: -0.45, y: -0.06, z: 0.08, r: 0.38 }, // 左側雲球
    { x: 0.48, y: -0.05, z: -0.06, r: 0.4 }, // 右側雲球
    { x: 0.16, y: 0.22, z: 0.12, r: 0.34 }, // 上方偏右雲球
    { x: -0.18, y: 0.16, z: -0.1, r: 0.3 } // 上方偏左雲球
  ]; // 結束雲球規格陣列

  puffSpecs.forEach((pf) => { // 逐一建立組成雲朵的白色球體
    const puff = new THREE.Mesh(new THREE.SphereGeometry(pf.r, 12, 10), cloudMat); // 建立白色球體
    puff.position.set(pf.x, pf.y, pf.z); // 設定球體相對位置
    puff.scale.set(1.15, 0.85, 1.05); // 略微壓扁呈現蓬鬆雲朵感
    puff.castShadow = true; // 開啟陰影投射
    puff.receiveShadow = true; // 開啟陰影接收
    cloud.add(puff); // 加入白雲群組
  }); // 結束雲球建立迴圈

  cloud.scale.set(scale, scale, scale); // 依比例縮放整朵白雲
  return cloud; // 回傳白雲群組
} // 結束 createCloudCluster 函式

// 依附圖藍色天空之城風格建立第 5 塊平台（建築物浮於平台上空，地面與空中皆點綴球體組合白色雲朵）
function createSkyCityPlatform(scene, px, py, pz) { // 定義建立藍色天空之城場景的函式
  const sGroup = new THREE.Group(); // 建立天空之城平台基準群組
  const marbleMat = new THREE.MeshLambertMaterial({ color: 0xf0ece1, flatShading: true }); // 建立象牙白古典神殿大理石材質
  const trimMat = new THREE.MeshLambertMaterial({ color: 0xd6cfc0, flatShading: true }); // 建立略深石階與拱頂材質
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x8f9aa3, flatShading: true }); // 建立浮空島底部岩石材質
  const mossMat = new THREE.MeshLambertMaterial({ color: 0x6ab04c, flatShading: true }); // 建立攀附於神殿的青綠苔蘚植栽材質
  const waterfallMat = new THREE.MeshBasicMaterial({ color: 0xcbf6ff, transparent: true, opacity: 0.78 }); // 建立傾瀉而下的半透明瀑布水流材質

  floatingSkyCity = new THREE.Group(); // 建立浮於平台上空的空中神殿群組
  floatingSkyCity.position.set(0, 4.1, 0); // 將整座天空之城建築抬升至平台上空 4.1 單位處漂浮
  sGroup.add(floatingSkyCity); // 加入天空之城群組

  const islandBase = new THREE.Mesh(new THREE.ConeGeometry(3.5, 2.2, 7), rockMat); // 建立浮空神殿下方的倒錐形浮空岩底
  islandBase.rotation.x = Math.PI; // 倒轉圓錐使尖端朝下懸浮
  islandBase.position.set(0.5, -1.1, -0.8); // 位於浮空露台正下方
  islandBase.castShadow = true; // 開啟陰影投射
  floatingSkyCity.add(islandBase); // 加入浮空建築群組

  const lowerTerrace = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.05, 5.0), marbleMat); // 建立空中神殿第一層大型古典石座
  lowerTerrace.position.set(0.5, 0.525, -0.8); // 放置於浮空島頂面
  lowerTerrace.castShadow = true; // 開啟陰影投射
  lowerTerrace.receiveShadow = true; // 開啟陰影接收
  floatingSkyCity.add(lowerTerrace); // 加入浮空建築群組

  const skyGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }); // 建立神殿拱窗暖黃發光材質
  const vineMat = new THREE.MeshLambertMaterial({ color: 0x569e3e, flatShading: true }); // 建立深翠綠爬牆藤蔓材質

  const terraceCornice = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 5.2), trimMat); // 建立第一層露台頂緣古典石線腳
  terraceCornice.position.set(0.5, 1.08, -0.8); // 蓋於第一層露台頂端
  floatingSkyCity.add(terraceCornice); // 加入浮空建築群組

  for (let rx = -2.2; rx <= 3.2; rx += 0.45) { // 在第一層露台前緣加上古典石欄杆柱
    const bal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), trimMat); // 欄杆石柱
    bal.position.set(rx, 1.24, 1.65); // 沿露台前緣排列
    floatingSkyCity.add(bal); // 加入浮空建築群組
  } // 結束露台欄杆迴圈
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 0.12), trimMat); // 露台欄杆頂部扶手
  topRail.position.set(0.5, 1.38, 1.65); // 蓋於欄杆柱上方
  floatingSkyCity.add(topRail); // 加入浮空建築群組

  for (let cx = -2.0; cx <= 3.0; cx += 1.0) { // 在第一層露台前方排列古典拱廊列柱（含柱礎與柱頭）
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.05, 8), trimMat); // 古典圓石柱
    col.position.set(cx, 0.525, 1.78); // 貼於神殿正面邊緣
    col.castShadow = true; // 開啟陰影投射
    floatingSkyCity.add(col); // 加入浮空建築群組

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.36), marbleMat); // 柱頭方帽裝飾
    cap.position.set(cx, 1.02, 1.78); // 放置於石柱頂端
    floatingSkyCity.add(cap); // 加入浮空建築群組
  } // 結束列柱迴圈

  [-1.5, -0.5, 0.5, 1.5, 2.5].forEach((wx) => { // 在第一層露台正面與側面加上多扇古典拱窗
    addCastleArchedWindow(floatingSkyCity, wx, 0.56, 1.72, 0, 1.05, trimMat, skyGlowMat); // 第一層正面發光拱窗
  }); // 結束露台正面窗戶迴圈
  [-1.8, -0.6, 0.6].forEach((wz) => { // 在第一層露台左右側面加上發光拱窗
    addCastleArchedWindow(floatingSkyCity, -2.52, 0.56, wz, -Math.PI * 0.5, 1.0, trimMat, skyGlowMat); // 左側拱窗
    addCastleArchedWindow(floatingSkyCity, 3.52, 0.56, wz, Math.PI * 0.5, 1.0, trimMat, skyGlowMat); // 右側拱窗
  }); // 結束露台側面窗戶迴圈

  const upperTemple = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.2, 3.0), marbleMat); // 建立第二層神殿主建築
  upperTemple.position.set(0.4, 1.65, -1.1); // 疊於第一層露台上方
  upperTemple.castShadow = true; // 開啟陰影投射
  floatingSkyCity.add(upperTemple); // 加入浮空建築群組

  [-0.9, 0.4, 1.7].forEach((wx) => { // 在第二層神殿正面與側面加上發光古典拱窗
    addCastleArchedWindow(floatingSkyCity, wx, 1.72, 0.42, 0, 0.95, trimMat, skyGlowMat); // 二樓神殿正面拱窗
  }); // 結束二樓正面窗戶迴圈
  [-1.6, -0.6].forEach((wz) => { // 在二樓神殿左側加上發光拱窗
    addCastleArchedWindow(floatingSkyCity, -1.62, 1.72, wz, -Math.PI * 0.5, 0.92, trimMat, skyGlowMat); // 二樓左側拱窗
  }); // 結束二樓側面窗戶迴圈

  for (let tx = -1.2; tx <= 1.8; tx += 0.6) { // 在第二層神殿正面排列六根帕德嫩式圓柱
    const tCol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.2, 8), marbleMat); // 神殿正面列柱
    tCol.position.set(tx, 1.65, 0.52); // 排列於門廊前
    tCol.castShadow = true; // 開啟陰影投射
    floatingSkyCity.add(tCol); // 加入浮空建築群組
  } // 結束神殿圓柱迴圈

  const pediment = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 3), trimMat); // 建立神殿頂部三角形希臘山牆屋頂
  pediment.rotation.x = Math.PI * 0.5; // 轉正三角形面對前方
  pediment.position.set(0.4, 2.75, -1.05); // 放置於神殿二樓頂端
  pediment.scale.set(0.98, 1.0, 0.42); // 壓扁成古典三角山牆比例
  pediment.castShadow = true; // 開啟陰影投射
  floatingSkyCity.add(pediment); // 加入浮空建築群組

  const towerSide = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.9, 1.5), marbleMat); // 建立右側方形高塔閣樓
  towerSide.position.set(2.5, 1.95, -1.6); // 放置於神殿右後方
  towerSide.castShadow = true; // 開啟陰影投射
  floatingSkyCity.add(towerSide); // 加入浮空建築群組

  addCastleArchedWindow(floatingSkyCity, 2.5, 2.35, -0.84, 0, 0.9, trimMat, skyGlowMat); // 右側高塔正面高窗
  addCastleArchedWindow(floatingSkyCity, 3.19, 2.35, -1.6, Math.PI * 0.5, 0.9, trimMat, skyGlowMat); // 右側高塔右側高窗

  const cupolaDome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), trimMat); // 建立右側小圓頂涼亭
  cupolaDome.position.set(2.5, 2.92, -1.6); // 蓋於右側高塔頂端
  floatingSkyCity.add(cupolaDome); // 加入浮空建築群組

  [[-1.8, 1.15, 1.1], [2.2, 1.15, 0.9], [0.4, 2.35, 0.1], [-2.0, 0.85, -2.2]].forEach(([mx, my, mz]) => { // 在空中神殿邊緣加上綠意植栽與垂藤苔蘚
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 0), mossMat); // 低多邊形綠植叢
    bush.position.set(mx, my, mz); // 放置於神殿露台角落
    bush.castShadow = true; // 開啟陰影投射
    floatingSkyCity.add(bush); // 加入浮空建築群組
  }); // 結束綠植迴圈

  [ // 在神殿與高塔外牆加上攀爬向上與垂落的綠色爬牆植物藤蔓
    { x: -2.5, y: 0.45, z: 1.5, h: 1.1 }, // 左前牆角爬牆植物
    { x: -1.62, y: 1.55, z: 0.35, h: 1.05 }, // 二樓左牆角爬牆植物
    { x: 3.5, y: 0.5, z: 1.4, h: 1.15 }, // 右前牆角爬牆植物
    { x: 3.18, y: 1.75, z: -0.9, h: 1.35 }, // 右側高塔攀牆植物
    { x: 0.4, y: 0.25, z: 1.75, h: 0.75 } // 露台正面垂藤植物
  ].forEach((iv) => { // 逐一建立綠意爬牆藤蔓葉簇
    for (let k = 0; k < 4; k++) { // 每處由 4 團漸小的綠葉球串連成爬牆藤蔓
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 - k * 0.03, 0), k % 2 === 0 ? vineMat : mossMat); // 交錯深淺綠葉球
      leaf.position.set(iv.x + (k % 2 === 0 ? 0.06 : -0.06), iv.y + k * (iv.h * 0.28), iv.z); // 沿牆面向上攀附
      leaf.castShadow = true; // 開啟陰影投射
      floatingSkyCity.add(leaf); // 加入浮空建築群組
    } // 結束單條藤蔓迴圈
  }); // 結束爬牆植物迴圈

  [[-0.8, 1.72], [1.9, 1.72]].forEach(([wx, wz]) => { // 從空中神殿邊緣傾瀉而下的長條瀑布水流
    const fall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.1, 0.12), waterfallMat); // 半透明長瀑布水柱
    fall.position.set(wx, -2.05, wz); // 從高空一直流向下方藍色平台
    floatingSkyCity.add(fall); // 加入浮空建築群組
  }); // 結束瀑布迴圈

  [[-2.2, -0.4, 1.4], [2.4, -0.5, 1.2], [0.2, -0.9, -2.2]].forEach(([cx, cy, cz]) => { // 在浮空神殿底部周圍加上托住島嶼的球體白雲
    const underCloud = createCloudCluster(1.25); // 建立較大的白雲托住天空之城
    underCloud.position.set(cx, cy, cz); // 放置於浮空島底部周圍
    floatingSkyCity.add(underCloud); // 加入浮空建築群組
  }); // 結束托島白雲迴圈

  const groundCloudSpecs = [ // 定義藍色平台地面上的白色球體雲朵位置與大小
    { x: -4.2, z: -4.2, s: 1.05 }, // 平台左後角地面白雲
    { x: 4.3, z: -4.1, s: 1.15 }, // 平台右後角地面白雲
    { x: -4.1, z: 4.2, s: 1.1 }, // 平台左前角地面白雲
    { x: 4.2, z: 4.1, s: 1.25 }, // 平台右前角地面白雲
    { x: 0.2, z: 4.5, s: 0.9 }, // 平台前緣地面白雲
    { x: 4.6, z: 0.2, s: 0.95 } // 平台右緣地面白雲
  ]; // 結束地面白雲配置陣列

  groundCloudSpecs.forEach((gc) => { // 逐一在藍色平台地面放置球體組成的白色雲朵
    const gCloud = createCloudCluster(gc.s); // 建立地面白雲
    gCloud.position.set(gc.x, 0.22 * gc.s, gc.z); // 平貼放置於藍色平台表面
    sGroup.add(gCloud); // 加入天空之城平台群組
    obstacles.push({ type: 'circle', x: px + gc.x, z: pz + gc.z, r: 0.75 * gc.s }); // 登錄地面雲朵碰撞半徑
  }); // 結束地面白雲迴圈

  const airCloudSpecs = [ // 定義空中漂浮的白色球體雲朵座標與大小
    { x: -4.8, y: 2.8, z: 3.4, s: 1.15, sp: 0.7 }, // 天空之城左前上方漂浮白雲
    { x: 5.2, y: 3.4, z: 2.8, s: 1.35, sp: 0.55 }, // 天空之城右前上方漂浮白雲
    { x: -4.4, y: 5.8, z: -3.6, s: 1.2, sp: 0.65 }, // 天空之城左後高空漂浮白雲
    { x: 4.6, y: 6.4, z: -3.2, s: 1.4, sp: 0.5 }, // 天空之城右後高空漂浮白雲
    { x: 0.5, y: 7.5, z: 1.8, s: 1.1, sp: 0.8 }, // 神殿屋頂上方高空漂浮白雲
    { x: -7.5, y: 4.6, z: -1.5, s: 1.3, sp: 0.6 } // 橋樑上空遠處漂浮白雲
  ]; // 結束空中白雲配置陣列

  airCloudSpecs.forEach((ac) => { // 逐一在空中建立白色球體雲朵並登錄飄浮動畫
    const aCloud = createCloudCluster(ac.s); // 建立空中白雲
    aCloud.position.set(ac.x, ac.y, ac.z); // 設定空中高度座標
    sGroup.add(aCloud); // 加入群組
    floatingClouds.push({ mesh: aCloud, baseY: ac.y, baseX: ac.x, speed: ac.sp, phase: Math.random() * Math.PI * 2 }); // 登錄漂浮白雲動畫資料
  }); // 結束空中白雲迴圈

  [[-4.8, 4.8], [4.8, 4.8], [-4.8, -4.8], [4.8, -4.8], [0, 5.2]].forEach(([pxOff, pzOff]) => { // 在平台下方加入延伸至水面的古典石柱
    const underPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.2, 8), trimMat); // 水中支撐石柱
    underPillar.position.set(pxOff, -0.65, pzOff); // 垂直向下插入水中
    sGroup.add(underPillar); // 加入群組
  }); // 結束水中石柱迴圈

  sGroup.position.set(px, py, pz); // 設定天空之城位於第 5 塊平台座標
  scene.add(sGroup); // 將藍色天空之城加入場景
} // 結束 createSkyCityPlatform 函式


// 依附圖白金天使風格建立藍色平台靜止揮手天使（站於地面、腳下附帶半透明淺藍底圓與藍色外框線）
function createAngel(scene, x, y, z, rotY) { // 定義建立天使角色的函式
  const angelGroup = new THREE.Group(); // 建立天使整體群組

  const circleFillGeo = new THREE.CircleGeometry(0.85, 32); // 建立角色下方的淺藍色圓形底盤幾何體
  const circleFillMat = new THREE.MeshBasicMaterial({ // 建立半透明淺藍色材質
    color: 0x87cefa, // 設定為淺藍色
    transparent: true, // 開啟透明度支援
    opacity: 0.5, // 設定透明度為 50%
    side: THREE.DoubleSide // 雙面可見
  }); // 結束淺藍色材質設定
  const circleFill = new THREE.Mesh(circleFillGeo, circleFillMat); // 建立淺藍圓形網格
  circleFill.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleFill.position.y = 0.015; // 略高於平台表面避免閃爍
  angelGroup.add(circleFill); // 將淺藍圓形加入天使群組

  const circleBorderGeo = new THREE.RingGeometry(0.82, 0.9, 32); // 建立藍色外框線圓環幾何體
  const circleBorderMat = new THREE.MeshBasicMaterial({ // 建立藍色框線材質
    color: 0x1e6fd9, // 設定為鮮明藍色框線
    side: THREE.DoubleSide // 雙面可見
  }); // 結束藍色框線材質設定
  const circleBorder = new THREE.Mesh(circleBorderGeo, circleBorderMat); // 建立藍色框線網格
  circleBorder.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleBorder.position.y = 0.02; // 略高於淺藍底圓顯示清晰框線
  angelGroup.add(circleBorder); // 將藍色框線加入天使群組

  const whiteDressMat = new THREE.MeshLambertMaterial({ color: 0xf9f7f2, flatShading: true }); // 建立純白長裙與長袖材質
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xd4af37, flatShading: true }); // 建立閃耀金色滾邊、翅膀與皇冠材質
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xffd3b4 }); // 建立柔和皮膚材質
  const hairMat = new THREE.MeshLambertMaterial({ color: 0xd9a84e }); // 建立金棕色波浪長髮材質
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 }); // 建立黑眼睛材質

  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.46, 0.74, 14), whiteDressMat); // 建立白色長裙擺
  skirt.position.y = 0.39; // 站在地面上方
  skirt.castShadow = true; // 開啟陰影投射
  skirt.receiveShadow = true; // 開啟陰影接收
  angelGroup.add(skirt); // 加入天使群組

  const goldHem = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 6, 18), goldMat); // 建立裙襬底部金色雕花滾邊
  goldHem.rotation.x = Math.PI * 0.5; // 水平環繞裙底
  goldHem.position.y = 0.05; // 貼於裙襬最下緣
  angelGroup.add(goldHem); // 加入天使群組

  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.34, 10), whiteDressMat); // 建立白色上衣
  bodice.position.y = 0.88; // 放置於長裙上方
  bodice.castShadow = true; // 開啟陰影投射
  angelGroup.add(bodice); // 加入天使群組

  const goldBelt = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.024, 6, 14), goldMat); // 建立金色腰帶
  goldBelt.rotation.x = Math.PI * 0.5; // 水平環繞腰部
  goldBelt.position.y = 0.74; // 設定腰帶高度
  angelGroup.add(goldBelt); // 加入天使群組

  const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 14), goldMat); // 建立領口金色飾邊
  goldCollar.rotation.x = Math.PI * 0.5; // 水平環繞領口
  goldCollar.position.y = 1.03; // 貼於肩頸處
  angelGroup.add(goldCollar); // 加入天使群組

  [-1, 1].forEach((side) => { // 在背後建立左右展翅的層次金色天使羽翼
    const wingGroup = new THREE.Group(); // 單側翅膀群組
    wingGroup.position.set(side * 0.12, 0.94, -0.14); // 接在背部肩胛骨位置
    wingGroup.rotation.y = side * -0.25; // 微向後張開
    wingGroup.rotation.z = side * -0.35; // 向上斜展

    for (let f = 0; f < 4; f++) { // 以 4 片漸長扁平金羽組成優美翅膀輪廓
      const feather = new THREE.Mesh(new THREE.BoxGeometry(0.28 + f * 0.1, 0.14 - f * 0.015, 0.04), goldMat); // 金色羽毛層
      feather.position.set(side * (0.2 + f * 0.1), 0.12 + f * 0.1, 0); // 往外上方排列
      feather.rotation.z = side * (0.35 + f * 0.12); // 漸層上揚角度
      feather.castShadow = true; // 開啟陰影投射
      wingGroup.add(feather); // 加入翅膀群組
    } // 結束羽毛迴圈
    angelGroup.add(wingGroup); // 加入天使群組
  }); // 結束雙翅迴圈

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skinMat); // 建立天使圓潤頭部
  head.position.y = 1.24; // 設定頭部高度
  head.castShadow = true; // 開啟陰影投射
  angelGroup.add(head); // 加入天使群組

  [-0.07, 0.07].forEach((ex) => { // 加上左右雙眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat); // 建立眼睛圓球
    eye.position.set(ex, 1.24, 0.185); // 貼於臉部前方
    angelGroup.add(eye); // 加入天使群組
  }); // 結束雙眼迴圈

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat); // 建立金棕色波浪秀髮
  hair.position.y = 1.25; // 覆蓋頭頂與後腦
  hair.rotation.x = -0.35; // 向後傾露出臉部
  angelGroup.add(hair); // 加入天使群組

  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 16), goldMat); // 建立頭頂金色花環皇冠
  crown.rotation.x = Math.PI * 0.5 - 0.25; // 配合頭部角度斜戴
  crown.position.set(0, 1.38, 0.02); // 戴於頭頂
  angelGroup.add(crown); // 加入天使群組

  const leftArmJoint = new THREE.Group(); // 建立左肩關節群組（優雅微張）
  leftArmJoint.position.set(-0.17, 0.98, 0); // 設定左肩位置
  leftArmJoint.rotation.z = 0.3; // 微向外張開
  angelGroup.add(leftArmJoint); // 加入天使群組

  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.24, 8), whiteDressMat); // 左側白色喇叭長袖
  leftSleeve.position.y = -0.12; // 掛在左肩下
  leftArmJoint.add(leftSleeve); // 加入左肩關節

  const leftCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.05, 8), goldMat); // 左袖口金色滾邊
  leftCuff.position.y = -0.25; // 接在袖子末端
  leftArmJoint.add(leftCuff); // 加入左肩關節

  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat); // 左手
  leftHand.position.y = -0.3; // 接在袖口下方
  leftArmJoint.add(leftHand); // 加入左肩關節

  const rightArmJoint = new THREE.Group(); // 建立右肩關節群組（用於持續高舉揮手動畫）
  rightArmJoint.position.set(0.17, 0.98, 0); // 設定右肩位置
  angelGroup.add(rightArmJoint); // 加入天使群組

  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.24, 8), whiteDressMat); // 右側白色喇叭長袖
  rightSleeve.position.y = -0.12; // 掛在右肩下
  rightArmJoint.add(rightSleeve); // 加入右肩關節

  const rightCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.05, 8), goldMat); // 右袖口金色滾邊
  rightCuff.position.y = -0.25; // 接在袖子末端
  rightArmJoint.add(rightCuff); // 加入右肩關節

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat); // 右手
  rightHand.position.y = -0.3; // 接在袖口下方
  rightArmJoint.add(rightHand); // 加入右肩關節

  angelGroup.userData.rightArmJoint = rightArmJoint; // 儲存右肩關節參考供揮手動畫使用
  angelGroup.userData.circleFill = circleFill; // 儲存腳下底圓網格以便答對時變綠
  angelGroup.userData.circleBorder = circleBorder; // 儲存腳下外框網格以便答對時變綠
  angelGroup.position.set(x, y, z); // 設定天使站在藍色平台地面上的座標
  angelGroup.rotation.y = rotY; // 設定天使朝向角度
  scene.add(angelGroup); // 將天使加入場景
  wavingAngel = angelGroup; // 記錄至全域變數供每幀揮手動畫更新
  obstacles.push({ type: 'circle', x: x, z: z, r: 0.55 }); // 登錄天使圓形碰撞半徑
} // 結束 createAngel 函式

// 依附圖棕色圍裙手套鐵鎚造型建立灰色平台靜止揮手打鐵人（體型比其他角色大 0.5 倍即 1.5 倍，腳下附帶半透明淺藍底圓與藍框線）
function createBlacksmith(scene, x, y, z, rotY) { // 定義建立打鐵人角色的函式
  const smithGroup = new THREE.Group(); // 建立打鐵人整體群組

  const circleFillGeo = new THREE.CircleGeometry(0.75, 32); // 建立角色下方的淺藍色圓形底盤幾何體
  const circleFillMat = new THREE.MeshBasicMaterial({ // 建立半透明淺藍色材質
    color: 0x87cefa, // 設定為淺藍色
    transparent: true, // 開啟透明度支援
    opacity: 0.5, // 設定透明度為 50%
    side: THREE.DoubleSide // 雙面可見
  }); // 結束淺藍色材質設定
  const circleFill = new THREE.Mesh(circleFillGeo, circleFillMat); // 建立淺藍圓形網格
  circleFill.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleFill.position.y = 0.012; // 略高於平台表面避免閃爍
  smithGroup.add(circleFill); // 將淺藍圓形加入打鐵人群組

  const circleBorderGeo = new THREE.RingGeometry(0.72, 0.79, 32); // 建立藍色外框線圓環幾何體
  const circleBorderMat = new THREE.MeshBasicMaterial({ // 建立藍色框線材質
    color: 0x1e6fd9, // 設定為鮮明藍色框線
    side: THREE.DoubleSide // 雙面可見
  }); // 結束藍色框線材質設定
  const circleBorder = new THREE.Mesh(circleBorderGeo, circleBorderMat); // 建立藍色框線網格
  circleBorder.rotation.x = -Math.PI * 0.5; // 平貼於地面 XZ 平面
  circleBorder.position.y = 0.016; // 略高於淺藍底圓顯示清晰框線
  smithGroup.add(circleBorder); // 將藍色框線加入打鐵人群組

  const shirtMat = new THREE.MeshLambertMaterial({ color: 0xc8b89a, flatShading: true }); // 建立米卡其色短袖上衣材質
  const apronMat = new THREE.MeshLambertMaterial({ color: 0x6b4423, flatShading: true }); // 建立棕色皮圍裙材質
  const gloveMat = new THREE.MeshLambertMaterial({ color: 0x7a4f2d, flatShading: true }); // 建立棕色工作手套材質
  const bootMat = new THREE.MeshLambertMaterial({ color: 0x3b2a22 }); // 建立深咖啡色長靴材質
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf4c29f }); // 建立壯碩膚色材質
  const hairMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21, flatShading: true }); // 建立棕色頭髮與大鬍子材質
  const ironMat = new THREE.MeshLambertMaterial({ color: 0x6c757d, flatShading: true }); // 建立鐵鎚金屬鎚頭材質
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 }); // 建立黑眼睛材質

  [-0.12, 0.12].forEach((lx) => { // 建立雙腿與深棕色靴子
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.38, 8), bootMat); // 壯實腿部與皮靴
    leg.position.set(lx, 0.19, 0); // 站立於地面
    leg.castShadow = true; // 開啟陰影投射
    smithGroup.add(leg); // 加入群組
  }); // 結束雙腿迴圈

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.52, 10), shirtMat); // 建立寬厚壯碩的上半身軀幹
  torso.position.y = 0.64; // 設定軀幹高度
  torso.castShadow = true; // 開啟陰影投射
  smithGroup.add(torso); // 加入群組

  const apronSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.52, 10), apronMat); // 建立棕色長皮圍裙
  apronSkirt.position.set(0, 0.44, 0.03); // 覆蓋於身體前側至膝下
  apronSkirt.castShadow = true; // 開啟陰影投射
  smithGroup.add(apronSkirt); // 加入群組

  const apronChest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.06), apronMat); // 建立圍裙胸前護片
  apronChest.position.set(0, 0.78, 0.18); // 貼於胸前
  smithGroup.add(apronChest); // 加入群組

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.03, 6, 14), bootMat); // 建立腰際皮帶
  belt.rotation.x = Math.PI * 0.5; // 水平環繞腰間
  belt.position.y = 0.58; // 設定腰帶高度
  smithGroup.add(belt); // 加入群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skinMat); // 建立打鐵人頭部
  head.position.y = 1.08; // 設定頭部高度
  head.castShadow = true; // 開啟陰影投射
  smithGroup.add(head); // 加入群組

  [-0.065, 0.065].forEach((ex) => { // 加上左右雙眼
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat); // 眼睛圓球
    eye.position.set(ex, 1.1, 0.175); // 貼於臉部前方
    smithGroup.add(eye); // 加入群組
  }); // 結束雙眼迴圈

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), hairMat); // 建立棕色頭髮
  hair.position.y = 1.1; // 覆蓋頭頂與後腦
  hair.rotation.x = -0.3; // 向後傾露出臉部
  smithGroup.add(hair); // 加入群組

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 8), hairMat); // 建立濃密棕色大鬍子
  beard.rotation.x = Math.PI; // 尖端朝下
  beard.position.set(0, 0.96, 0.11); // 掛於下巴處
  smithGroup.add(beard); // 加入群組

  const leftArmJoint = new THREE.Group(); // 建立左肩關節群組（手戴手套自然垂放）
  leftArmJoint.position.set(-0.25, 0.84, 0); // 設定左肩位置
  leftArmJoint.rotation.z = 0.24; // 微向外垂放
  smithGroup.add(leftArmJoint); // 加入群組

  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.24, 8), skinMat); // 壯碩左上臂
  leftArm.position.y = -0.12; // 掛在左肩下
  leftArmJoint.add(leftArm); // 加入左肩關節

  const leftGlove = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.16, 8), gloveMat); // 左手棕色工作手套
  leftGlove.position.y = -0.28; // 套於前臂與手掌
  leftArmJoint.add(leftGlove); // 加入左肩關節

  const rightArmJoint = new THREE.Group(); // 建立右肩關節群組（手戴手套拿鐵鎚持續揮手）
  rightArmJoint.position.set(0.25, 0.84, 0); // 設定右肩位置
  smithGroup.add(rightArmJoint); // 加入群組

  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.24, 8), skinMat); // 壯碩右上臂
  rightArm.position.y = -0.12; // 掛在右肩下
  rightArmJoint.add(rightArm); // 加入右肩關節

  const rightGlove = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.16, 8), gloveMat); // 右手棕色工作手套
  rightGlove.position.y = -0.28; // 套於前臂與手掌
  rightArmJoint.add(rightGlove); // 加入右肩關節

  const hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.42, 6), apronMat); // 鐵鎚木質握柄
  hammerHandle.rotation.x = Math.PI * 0.5; // 向前伸出握於手套中
  hammerHandle.position.set(0, -0.33, 0.14); // 放置於右手掌位置
  rightArmJoint.add(hammerHandle); // 加入右肩關節

  const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.22), ironMat); // 沉重灰色鐵鎚鎚頭
  hammerHead.position.set(0, -0.33, 0.34); // 裝於木柄前端
  hammerHead.castShadow = true; // 開啟陰影投射
  rightArmJoint.add(hammerHead); // 加入右肩關節

  smithGroup.userData.rightArmJoint = rightArmJoint; // 儲存右肩關節參考供揮手動畫使用
  smithGroup.userData.circleFill = circleFill; // 儲存腳下底圓網格以便答對時變綠
  smithGroup.userData.circleBorder = circleBorder; // 儲存腳下外框網格以便答對時變綠
  smithGroup.scale.set(1.5, 1.5, 1.5); // 將打鐵人體型放大為其他角色的 1.5 倍（大 0.5 倍）
  smithGroup.position.set(x, y, z); // 設定打鐵人站在灰色平台上的座標
  smithGroup.rotation.y = rotY; // 設定打鐵人朝向角度
  scene.add(smithGroup); // 將打鐵人加入場景
  wavingBlacksmith = smithGroup; // 記錄至全域變數供每幀揮手動畫更新
  obstacles.push({ type: 'circle', x: x, z: z, r: 0.78 }); // 登錄打鐵人圓形碰撞半徑
} // 結束 createBlacksmith 函式

// 依附圖歐風復古路燈造型設計（深咖啡銅色底座、飾環燈柱、弧形支臂與四角宮燈）
function createStreetLight(scene, x, y, z, rotY) { // 定義建立復古路燈的函式
  const lightGroup = new THREE.Group(); // 建立路燈群組

  const bronzeMat = new THREE.MeshLambertMaterial({ // 建立深咖啡銅色燈體材質
    color: 0x3b2a28, // 設定為附圖的深咖啡古銅色
    flatShading: true // 開啟平面著色呈現俐落稜角
  }); // 結束古銅色材質設定

  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 6), bronzeMat); // 建立底部六角形平底座板
  basePlate.position.y = 0.04; // 設定底座板貼齊地面
  basePlate.castShadow = true; // 開啟陰影投射
  lightGroup.add(basePlate); // 將底座板加入群組

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 0.65, 10), bronzeMat); // 建立漸縮錐形基座柱
  pedestal.position.y = 0.4; // 設定基座柱高度中心
  pedestal.castShadow = true; // 開啟陰影投射
  lightGroup.add(pedestal); // 將基座柱加入群組

  [0.74, 0.84, 1.8, 2.75].forEach((ry) => { // 在基座頂端與燈桿中段加上裝飾凸環
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), bronzeMat); // 建立圓形飾環
    ring.position.y = ry; // 設定飾環高度
    ring.castShadow = true; // 開啟陰影投射
    lightGroup.add(ring); // 將飾環加入群組
  }); // 結束飾環建立迴圈

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 2.75, 10), bronzeMat); // 建立細長漸縮主燈柱
  pole.position.y = 2.15; // 設定主燈柱高度中心
  pole.castShadow = true; // 開啟陰影投射
  lightGroup.add(pole); // 將主燈柱加入群組

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.3, 10), bronzeMat); // 建立燈柱頂端加粗裝飾套筒
  topCap.position.y = 3.58; // 設定頂端套筒高度
  topCap.castShadow = true; // 開啟陰影投射
  lightGroup.add(topCap); // 將頂端套筒加入群組

  const topDome = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.11, 0.1, 10), bronzeMat); // 建立燈柱最頂端圓錐蓋
  topDome.position.y = 3.78; // 設定圓錐蓋位置
  lightGroup.add(topDome); // 將圓錐蓋加入群組

  const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), bronzeMat); // 建立柱頂小圓球飾鈕
  topFinial.position.y = 3.86; // 設定小圓球位置
  lightGroup.add(topFinial); // 將小圓球加入群組

  const armHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.68), bronzeMat); // 建立頂部水平伸出的支臂
  armHoriz.position.set(0, 3.62, 0.36); // 設定支臂位置
  armHoriz.castShadow = true; // 開啟陰影投射
  lightGroup.add(armHoriz); // 將水平支臂加入群組

  const armStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), bronzeMat); // 建立下方斜撐弧感支架
  armStrut.position.set(0, 3.47, 0.28); // 設定斜撐位置
  armStrut.rotation.x = Math.PI * 0.34; // 傾斜連接燈柱與燈頭支臂
  armStrut.castShadow = true; // 開啟陰影投射
  lightGroup.add(armStrut); // 將斜撐加入群組

  const lanternZ = 0.7; // 定義懸吊宮燈頭的 Z 軸位置
  const lanternDome = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.14, 8), bronzeMat); // 建立燈頭頂部小穹頂
  lanternDome.position.set(0, 3.55, lanternZ); // 設定穹頂位置
  lightGroup.add(lanternDome); // 將穹頂加入群組

  const lanternFinial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), bronzeMat); // 建立燈頭頂端小飾球
  lanternFinial.position.set(0, 3.66, lanternZ); // 設定小飾球位置
  lightGroup.add(lanternFinial); // 將小飾球加入群組

  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.42, 0.18, 4), bronzeMat); // 建立四角飛簷斜頂燈罩
  roof.position.set(0, 3.4, lanternZ); // 設定燈罩位置
  roof.rotation.y = Math.PI * 0.25; // 旋轉 45 度讓四角對正前後左右
  roof.castShadow = true; // 開啟陰影投射
  lightGroup.add(roof); // 將斜頂燈罩加入群組

  const glassGeo = new THREE.CylinderGeometry(0.25, 0.13, 0.42, 4); // 建立上寬下窄的四角發光燈罩玻璃
  const glassMat = new THREE.MeshBasicMaterial({ // 建立明亮暖白發光材質
    color: 0xfffbe6 // 設定為柔和發光暖白色
  }); // 結束發光玻璃材質設定
  const glassMesh = new THREE.Mesh(glassGeo, glassMat); // 建立燈罩玻璃網格
  glassMesh.position.set(0, 3.12, lanternZ); // 設定燈罩玻璃位置
  glassMesh.rotation.y = Math.PI * 0.25; // 旋轉 45 度與屋頂對齊
  lightGroup.add(glassMesh); // 將燈罩玻璃加入群組

  const ribOffsets = [ // 定義四角宮燈邊框的四個角落水平座標
    [0.14, 0.14], // 右前角邊框
    [-0.14, 0.14], // 左前角邊框
    [0.14, -0.14], // 右後角邊框
    [-0.14, -0.14] // 左後角邊框
  ]; // 結束邊框座標陣列
  ribOffsets.forEach(([rx, rz]) => { // 逐一建立四根深色宮燈邊框柱
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.44, 6), bronzeMat); // 建立細邊框柱
    rib.position.set(rx * 1.15, 3.12, lanternZ + rz * 1.15); // 放置於燈罩玻璃四角邊緣
    rib.rotation.z = rx > 0 ? 0.18 : -0.18; // 配合玻璃下窄上寬微微向內傾斜
    rib.rotation.x = rz > 0 ? -0.18 : 0.18; // 配合玻璃前後傾角微微傾斜
    lightGroup.add(rib); // 將邊框柱加入群組
  }); // 結束邊框迴圈

  const bottomCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.05, 4), bronzeMat); // 建立燈籠底部收口蓋
  bottomCap.position.set(0, 2.9, lanternZ); // 設定底部收口位置
  bottomCap.rotation.y = Math.PI * 0.25; // 旋轉 45 度對齊四角
  lightGroup.add(bottomCap); // 將底部收口加入群組

  const lampLight = new THREE.PointLight(0xffe8a3, 0.4, 9); // 建立柔和的暖黃色點光源照明周圍
  lampLight.position.set(0, 3.05, lanternZ); // 將點光源對準燈籠發光處
  lightGroup.add(lampLight); // 將點光源加入路燈群組

  lightGroup.position.set(x, y, z); // 設定路燈於平台上的位置
  lightGroup.rotation.y = rotY; // 設定路燈朝向的角度
  scene.add(lightGroup); // 將路燈群組加入場景
  obstacles.push({ type: 'circle', x: x, z: z, r: 0.38 }); // 登錄路燈圓形碰撞半徑
} // 結束 createStreetLight 函式

// 輔助函式：以圓柱與兩端圓球組合成膠囊形狀（相容 Three.js r128 版本）
function createCapsulePart(radius, length, material) { // 定義建立膠囊形狀元件的函式
  const capGroup = new THREE.Group(); // 建立膠囊群組
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 10), material); // 建立中央圓柱主體
  cyl.castShadow = true; // 開啟陰影投射
  cyl.receiveShadow = true; // 開啟陰影接收
  capGroup.add(cyl); // 加入中央圓柱

  const topSphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), material); // 建立頂端圓球蓋
  topSphere.position.y = length * 0.5; // 放置於圓柱頂端
  topSphere.castShadow = true; // 開啟陰影投射
  capGroup.add(topSphere); // 加入頂端圓球

  const bottomSphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), material); // 建立底端圓球蓋
  bottomSphere.position.y = -length * 0.5; // 放置於圓柱底端
  bottomSphere.castShadow = true; // 開啟陰影投射
  capGroup.add(bottomSphere); // 加入底端圓球
  return capGroup; // 回傳組裝完成的膠囊群組
} // 結束 createCapsulePart 函式

// 依附圖可愛公仔風格建立人物 NPC（球形頭、膠囊身體與手腳、頭身比約 1:2.5）
function makeChibi(options = {}) { // 定義建立可愛公仔角色的函式，可傳入髮型、褲長與服裝顏色參數
  const colorChoices = [0x3d9970, 0xe06c75, 0x5c9ead, 0xf0932b, 0x9b59b6]; // 定義隨機服裝與帽子的預設色票
  const outfitColor = options.outfitColor !== undefined ? options.outfitColor : colorChoices[Math.floor(Math.random() * colorChoices.length)]; // 若未指定顏色則隨機挑選
  const hairStyle = options.hairStyle || (Math.random() < 0.5 ? 'short' : 'long'); // 決定髮型為短髮或長髮
  const pantsStyle = options.pantsStyle || (Math.random() < 0.5 ? 'short' : 'long'); // 決定褲子為短褲或長褲

  const chibi = new THREE.Group(); // 建立整個人物 NPC 的根群組（總高約 1.30，頭徑 0.52，頭身比約 1:2.5）
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xffd3b4 }); // 建立柔和皮膚材質
  const outfitMat = new THREE.MeshLambertMaterial({ color: outfitColor }); // 建立統一顏色的上衣與帽子材質
  const hairColor = options.hairColor !== undefined ? options.hairColor : 0x2b211e; // 若未指定髮色則預設深棕黑色
  const hairMat = new THREE.MeshLambertMaterial({ color: hairColor }); // 建立頭髮材質
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x453d47 }); // 建立深紫灰色褲子材質
  const shoeMat = new THREE.MeshLambertMaterial({ color: 0xffffff }); // 建立白色鞋子材質
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 }); // 建立黑亮眼睛材質

  const headGroup = new THREE.Group(); // 建立頭部群組
  headGroup.position.set(0, 1.04, 0); // 設定頭部中心高度（頭直徑 0.52，整體身高 1.30 達成 1:2.5 比例）
  chibi.add(headGroup); // 將頭部群組加入人物

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), skinMat); // 建立圓滾滾的球體頭部
  headSphere.castShadow = true; // 開啟陰影投射
  headSphere.receiveShadow = true; // 開啟陰影接收
  headGroup.add(headSphere); // 將頭部球體加入頭部群組

  [-0.25, 0.25].forEach((ex) => { // 在頭部左右兩側加上可愛小耳朵
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat); // 建立圓形小耳朵
    ear.position.set(ex, -0.02, 0); // 設定耳朵位置
    headGroup.add(ear); // 加入頭部群組
  }); // 結束耳朵迴圈

  [-0.085, 0.085].forEach((ex) => { // 加上左右兩顆圓亮黑眼睛
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat); // 建立眼睛圓球
    eye.position.set(ex, 0.01, 0.245); // 貼在臉部前方
    headGroup.add(eye); // 加入頭部群組
  }); // 結束眼睛迴圈

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.268, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat); // 建立覆蓋後腦與頭頂的頭髮基底
  hairCap.rotation.x = -0.35; // 向後腦杓傾斜露出臉部五官
  hairCap.castShadow = true; // 開啟陰影投射
  headGroup.add(hairCap); // 將頭髮基底加入頭部群組

  if (hairStyle === 'long') { // 若為長髮造型則加上後方馬尾與長髮球簇
    const pony1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), hairMat); // 建立馬尾上段髮束
    pony1.position.set(0, -0.05, -0.26); // 放置於後腦下方
    pony1.castShadow = true; // 開啟陰影投射
    headGroup.add(pony1); // 加入頭部群組

    const pony2 = createCapsulePart(0.095, 0.22, hairMat); // 建立長髮馬尾下擺膠囊
    pony2.position.set(0, -0.22, -0.29); // 垂在背部上方
    pony2.rotation.x = 0.25; // 微向外翹起增加動感
    headGroup.add(pony2); // 加入頭部群組
  } // 結束長髮造型判斷

  const hatCap = new THREE.Mesh(new THREE.SphereGeometry(0.278, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), outfitMat); // 建立與衣服同色的圓帽
  hatCap.position.set(0, 0.02, -0.01); // 戴在頭頂略偏後方露出前額瀏海
  hatCap.rotation.x = -0.28; // 微向後傾貼近附圖帽型
  hatCap.castShadow = true; // 開啟陰影投射
  headGroup.add(hatCap); // 將帽子加入頭部群組

  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.035, 8, 20), outfitMat); // 建立毛帽邊緣捲邊
  hatBrim.rotation.x = Math.PI * 0.5 - 0.28; // 配合帽子角度傾斜
  hatBrim.position.set(0, 0.06, -0.02); // 設定捲邊位置
  headGroup.add(hatBrim); // 將帽緣加入頭部群組

  const torso = createCapsulePart(0.145, 0.22, outfitMat); // 建立膠囊形狀的上半身軀幹（與帽子同色）
  torso.position.set(0, 0.58, 0); // 設定軀幹中心高度
  chibi.add(torso); // 將軀幹加入人物

  const hipPelvis = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 10), pantsMat); // 建立與褲子同色的臀部銜接球
  hipPelvis.position.set(0, 0.42, 0); // 放置於軀幹底部
  chibi.add(hipPelvis); // 將臀部加入人物

  const leftArmJoint = new THREE.Group(); // 建立左肩關節群組（旋轉軸心位於肩膀）
  leftArmJoint.position.set(-0.18, 0.69, 0); // 設定左肩關節座標
  chibi.add(leftArmJoint); // 將左肩關節掛到人物上

  const leftSleeve = createCapsulePart(0.065, 0.07, outfitMat); // 建立左短袖袖子膠囊
  leftSleeve.position.set(0, -0.05, 0); // 掛在左肩關節下方
  leftArmJoint.add(leftSleeve); // 加入左肩關節群組

  const leftArm = createCapsulePart(0.048, 0.2, skinMat); // 建立左手臂膠囊
  leftArm.position.set(0, -0.17, 0); // 接在左袖子下方
  leftArmJoint.add(leftArm); // 加入左肩關節群組

  const rightArmJoint = new THREE.Group(); // 建立右肩關節群組（旋轉軸心位於肩膀）
  rightArmJoint.position.set(0.18, 0.69, 0); // 設定右肩關節座標
  chibi.add(rightArmJoint); // 將右肩關節掛到人物上

  const rightSleeve = createCapsulePart(0.065, 0.07, outfitMat); // 建立右短袖袖子膠囊
  rightSleeve.position.set(0, -0.05, 0); // 掛在右肩關節下方
  rightArmJoint.add(rightSleeve); // 加入右肩關節群組

  const rightArm = createCapsulePart(0.048, 0.2, skinMat); // 建立右手臂膠囊
  rightArm.position.set(0, -0.17, 0); // 接在右袖子下方
  rightArmJoint.add(rightArm); // 加入右肩關節群組

  const leftLegJoint = new THREE.Group(); // 建立左髖關節群組（旋轉軸心位於大腿根部）
  leftLegJoint.position.set(-0.085, 0.4, 0); // 設定左髖關節座標
  chibi.add(leftLegJoint); // 將左髖關節掛到人物上

  const rightLegJoint = new THREE.Group(); // 建立右髖關節群組（旋轉軸心位於大腿根部）
  rightLegJoint.position.set(0.085, 0.4, 0); // 設定右髖關節座標
  chibi.add(rightLegJoint); // 將右髖關節掛到人物上

  [leftLegJoint, rightLegJoint].forEach((legJoint) => { // 依長褲或短褲設定為左右腿關節建立腿部與白鞋
    if (pantsStyle === 'short') { // 若為短褲造型
      const shortsUpper = createCapsulePart(0.075, 0.1, pantsMat); // 建立短褲褲管膠囊
      shortsUpper.position.set(0, -0.08, 0); // 掛在大腿上段
      legJoint.add(shortsUpper); // 加入腿部關節

      const bareLeg = createCapsulePart(0.05, 0.18, skinMat); // 建立露出的小腿皮膚膠囊
      bareLeg.position.set(0, -0.22, 0); // 接在短褲下方
      legJoint.add(bareLeg); // 加入腿部關節
    } else { // 若為長褲造型
      const longPant = createCapsulePart(0.068, 0.26, pantsMat); // 建立整條長褲褲管膠囊
      longPant.position.set(0, -0.17, 0); // 覆蓋整條腿部
      legJoint.add(longPant); // 加入腿部關節
    } // 結束長短褲判斷

    const shoe = createCapsulePart(0.062, 0.08, shoeMat); // 建立白色膠囊鞋子
    shoe.rotation.x = Math.PI * 0.5; // 轉成水平向前延伸當作腳掌
    shoe.position.set(0, -0.34, 0.03); // 放置於腳踝末端
    legJoint.add(shoe); // 加入腿部關節
  }); // 結束左右腿建立迴圈

  chibi.userData.leftArmJoint = leftArmJoint; // 儲存左肩關節參考供行走動畫使用
  chibi.userData.rightArmJoint = rightArmJoint; // 儲存右肩關節參考供行走動畫使用
  chibi.userData.leftLegJoint = leftLegJoint; // 儲存左髖關節參考供行走動畫使用
  chibi.userData.rightLegJoint = rightLegJoint; // 儲存右髖關節參考供行走動畫使用

  return chibi; // 回傳組裝完成的可愛公仔人物群組
} // 結束 makeChibi 函式

// 行走動畫函式：使用 sin 讓掛在關節群組上的手腳或馬的四肢前後擺動
function animateWalk(target, phase) { // 定義統一的行走擺動動畫函式（支援人物 NPC 與馬車的馬匹）
  const data = target.userData; // 取得儲存在物件 userData 中的關節參考
  if (data.horses) { // 若目標為馬車，則逐一驅動前方馬匹的四肢擺動
    data.horses.forEach((horse, idx) => { // 逐一處理每一匹馬
      animateWalk(horse, phase + idx * 0.35); // 兩匹馬略微錯開步伐相位更自然
    }); // 結束馬匹迴圈
    return; // 結束馬車分派
  } // 結束馬車判斷

  if (data.frontLeftLegJoint) { // 若目標為馬匹，使用 sin 讓四肢關節群組前後擺動
    const stride = Math.sin(phase) * 0.45; // 使用 sin 計算馬腿前後擺動幅度
    data.frontLeftLegJoint.rotation.x = stride; // 左前腳繞肩關節擺動
    data.backRightLegJoint.rotation.x = stride; // 右後腳與左前腳同向對角擺動
    data.frontRightLegJoint.rotation.x = -stride; // 右前腳反向擺動
    data.backLeftLegJoint.rotation.x = -stride; // 左後腳與右前腳同向對角擺動
    return; // 結束馬匹擺動
  } // 結束馬匹判斷

  if (data.leftLegJoint) { // 若目標為人物 NPC，使用 sin 讓手腳關節群組前後擺動
    const legSwing = Math.sin(phase) * 0.6; // 使用 sin 計算雙腿前後擺動角度
    const armSwing = Math.sin(phase) * 0.55; // 使用 sin 計算雙手前後擺動角度
    data.leftLegJoint.rotation.x = legSwing; // 左腿繞左髖關節前後擺動
    data.rightLegJoint.rotation.x = -legSwing; // 右腿反向繞右髖關節前後擺動
    data.leftArmJoint.rotation.x = -armSwing; // 左手與左腿反向繞左肩關節擺動
    data.rightArmJoint.rotation.x = armSwing; // 右手與右腿反向繞右肩關節擺動
  } // 結束人物判斷
} // 結束 animateWalk 函式

// 建立從一個點走到另一個點的人物 NPC（呼叫 makeChibi 建立角色）
function createPedestrian(scene, waypoints, speed, outfitColor) { // 定義建立行人的函式
  const personGroup = makeChibi({ outfitColor: outfitColor }); // 呼叫 makeChibi 隨機搭配短長髮與短長褲建立公仔 NPC
  personGroup.position.copy(waypoints[0]); // 將行人初始位置設定在第一個路徑點
  scene.add(personGroup); // 將行人加入場景

  movers.push({ // 將行人資訊登錄至全域 movers 陣列
    type: 'pedestrian', // 標記類型為行人
    mesh: personGroup, // 儲存公仔 3D 群組
    waypoints: waypoints, // 儲存路徑點陣列
    targetIndex: 1, // 設定下一個目標路徑點索引
    speed: speed, // 設定移動速度
    phase: Math.random() * Math.PI * 2 // 設定隨機初始擺動相位
  }); // 結束 movers 物件登錄
} // 結束 createPedestrian 函式

// 建立附圖造型的棕色馬匹（四肢分別掛在關節群組上，支援行走擺動動畫）
function makeHorse() { // 定義建立馬匹模型的函式
  const horse = new THREE.Group(); // 建立馬匹根群組

  const coatMat = new THREE.MeshLambertMaterial({ color: 0x7b533e, flatShading: true }); // 建立深棕色馬毛材質
  const harnessMat = new THREE.MeshLambertMaterial({ color: 0x242426 }); // 建立黑色韁繩與馬具材質
  const hoofMat = new THREE.MeshLambertMaterial({ color: 0x1d1d1f }); // 建立深黑色馬蹄材質

  const body = createCapsulePart(0.14, 0.44, coatMat); // 建立馬匹軀幹膠囊
  body.rotation.x = Math.PI * 0.5; // 橫放成為水平馬身
  body.position.set(0, 0.54, 0); // 設定馬身高度
  horse.add(body); // 將馬身加入群組

  const chestStrap = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 6, 12), harnessMat); // 建立馬身黑色胸帶馬具
  chestStrap.position.set(0, 0.54, 0.14); // 套在馬胸前
  horse.add(chestStrap); // 加入群組

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.34, 8), coatMat); // 建立斜向上的馬頸
  neck.position.set(0, 0.72, 0.25); // 放置於馬身前方
  neck.rotation.x = 0.55; // 向前上方傾斜
  neck.castShadow = true; // 開啟陰影投射
  horse.add(neck); // 加入群組

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.28), coatMat); // 建立馬頭與口鼻
  head.position.set(0, 0.85, 0.38); // 放置於馬頸頂端
  head.rotation.x = 0.35; // 微微低頭呈拉車姿態
  head.castShadow = true; // 開啟陰影投射
  horse.add(head); // 加入群組

  [-0.05, 0.05].forEach((ex) => { // 加上左右尖馬耳與黑色眼罩
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.08, 5), coatMat); // 建立尖耳朵
    ear.position.set(ex, 0.96, 0.32); // 立於頭頂
    horse.add(ear); // 加入群組

    const blinker = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.06), harnessMat); // 建立黑色馬眼罩
    blinker.position.set(ex * 1.45, 0.87, 0.37); // 貼於馬眼外側
    horse.add(blinker); // 加入群組
  }); // 結束耳朵與眼罩迴圈

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 6), harnessMat); // 建立深色馬尾
  tail.position.set(0, 0.44, -0.32); // 垂掛於馬臀後方
  tail.rotation.x = -0.35; // 微向外揚
  horse.add(tail); // 加入群組

  const legCoords = [ // 定義四肢關節群組的名稱與座標
    { key: 'frontLeftLegJoint', x: -0.09, y: 0.46, z: 0.18 }, // 左前腿關節
    { key: 'frontRightLegJoint', x: 0.09, y: 0.46, z: 0.18 }, // 右前腿關節
    { key: 'backLeftLegJoint', x: -0.09, y: 0.46, z: -0.18 }, // 左後腿關節
    { key: 'backRightLegJoint', x: 0.09, y: 0.46, z: -0.18 } // 右後腿關節
  ]; // 結束四肢關節座標陣列

  legCoords.forEach((lc) => { // 逐一建立四肢關節群組並掛上馬腿與馬蹄
    const joint = new THREE.Group(); // 建立該腿的旋轉關節群組
    joint.position.set(lc.x, lc.y, lc.z); // 設定關節軸心於肩膀或臀部

    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.4, 8), coatMat); // 建立馬腿圓柱
    leg.position.y = -0.2; // 往下掛在關節下方
    leg.castShadow = true; // 開啟陰影投射
    joint.add(leg); // 加入關節群組

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.07, 8), hoofMat); // 建立深黑色馬蹄
    hoof.position.y = -0.42; // 接在馬腿最底端
    joint.add(hoof); // 加入關節群組

    horse.add(joint); // 將關節群組加入馬匹
    horse.userData[lc.key] = joint; // 儲存關節參考至 userData 供 animateWalk 使用
  }); // 結束四肢建立迴圈

  return horse; // 回傳組裝完成的馬匹群組
} // 結束 makeHorse 函式

// 依附圖黑金維多利亞馬車風格設計（雙馬、馬車夫、金邊黑車廂、車燈與四輪）
function createCarriage(scene, waypoints, speed) { // 定義建立行駛中馬車的函式
  const carriageGroup = new THREE.Group(); // 建立馬車與馬匹的整體群組

  const blackMat = new THREE.MeshLambertMaterial({ color: 0x1e1f24 }); // 建立黑漆車廂材質
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xd4af37 }); // 建立華麗金色飾邊與車燈座材質
  const wheelMat = new THREE.MeshLambertMaterial({ color: 0x9aa3ad }); // 建立銀灰色金屬車輪材質
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }); // 建立暖黃透光車窗與車燈玻璃材質
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xede7e1 }); // 建立車夫淺色臉部材質

  const horses = []; // 建立陣列儲存車前兩匹馬
  [-0.24, 0.24].forEach((hx) => { // 在馬車前方左右並排建立兩匹棕色馬
    const horse = makeHorse(); // 呼叫 makeHorse 建立馬匹
    horse.position.set(hx, 0, 0.85); // 放置於馬車前方
    carriageGroup.add(horse); // 加入馬車群組
    horses.push(horse); // 記錄馬匹參考
  }); // 結束雙馬迴圈
  carriageGroup.userData.horses = horses; // 將馬匹陣列存於 userData 供 animateWalk 呼叫

  const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.35, 6), blackMat); // 建立雙馬之間的黑色牽引木桿
  centerPole.rotation.x = Math.PI * 0.5; // 水平前後延伸
  centerPole.position.set(0, 0.44, 0.55); // 連接馬胸前與車架底盤
  carriageGroup.add(centerPole); // 加入群組

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 1.05), blackMat); // 建立黑色主車廂
  cabin.position.set(0, 0.86, -0.55); // 放置於後方車輪上方
  cabin.castShadow = true; // 開啟陰影投射
  cabin.receiveShadow = true; // 開啟陰影接收
  carriageGroup.add(cabin); // 加入群組

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 1.12), goldMat); // 建立車廂頂部金色飾框
  roofTrim.position.set(0, 1.29, -0.55); // 蓋在車廂頂緣
  carriageGroup.add(roofTrim); // 加入群組

  [-0.47, 0.47].forEach((sx) => { // 在車廂左右兩側加上金色窗框與透光車窗、金色提燈
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.55), glassMat); // 側邊透光車窗
    sideWin.position.set(sx, 0.94, -0.55); // 貼於車廂兩側
    carriageGroup.add(sideWin); // 加入群組

    const sideGold = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.96), goldMat); // 車廂側邊金色腰線
    sideGold.position.set(sx, 0.62, -0.55); // 貼於車門下方
    carriageGroup.add(sideGold); // 加入群組

    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.14, 6), glassMat); // 金色車側小提燈
    lantern.position.set(sx * 1.08, 1.08, 0.02); // 掛在車廂前側兩旁
    carriageGroup.add(lantern); // 加入群組
  }); // 結束車廂兩側裝飾迴圈

  const driverBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.36), blackMat); // 建立前方車夫高座椅
  driverBox.position.set(0, 0.78, 0.12); // 放置於車廂正前方
  driverBox.castShadow = true; // 開啟陰影投射
  carriageGroup.add(driverBox); // 加入群組

  const coachmanBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.32, 8), blackMat); // 建立車夫黑色西裝軀幹
  coachmanBody.position.set(0, 1.08, 0.1); // 坐於車夫座上
  carriageGroup.add(coachmanBody); // 加入群組

  const coachmanHead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), skinMat); // 建立車夫頭部
  coachmanHead.position.set(0, 1.3, 0.1); // 放置於身體上方
  carriageGroup.add(coachmanHead); // 加入群組

  const bowlerHat = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.09, 10), blackMat); // 建立車夫黑色圓頂禮帽
  bowlerHat.position.set(0, 1.38, 0.1); // 戴在車夫頭頂
  carriageGroup.add(bowlerHat); // 加入群組

  const wheels = []; // 建立陣列儲存四個車輪供行駛時旋轉
  const wheelConfigs = [ // 定義前小後大四個車輪的位置與半徑
    { x: -0.5, y: 0.24, z: 0.05, r: 0.24 }, // 左前小輪
    { x: 0.5, y: 0.24, z: 0.05, r: 0.24 }, // 右前小輪
    { x: -0.54, y: 0.38, z: -0.85, r: 0.38 }, // 左後大輪
    { x: 0.54, y: 0.38, z: -0.85, r: 0.38 } // 右後大輪
  ]; // 結束車輪配置陣列

  wheelConfigs.forEach((wc) => { // 逐一建立四個馬車車輪
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(wc.r, wc.r, 0.06, 14), wheelMat); // 建立銀灰車輪
    wheel.rotation.z = Math.PI * 0.5; // 轉成直立方向
    wheel.position.set(wc.x, wc.y, wc.z); // 設定車輪位置
    wheel.castShadow = true; // 開啟陰影投射
    carriageGroup.add(wheel); // 加入群組
    wheels.push(wheel); // 記錄車輪參考
  }); // 結束車輪建立迴圈

  carriageGroup.scale.set(0.88, 0.88, 0.88); // 調整整體尺寸確保順暢通過橋樑與平台
  carriageGroup.position.copy(waypoints[0]); // 設定馬車初始位置於起點
  scene.add(carriageGroup); // 將馬車加入場景

  movers.push({ // 將馬車資訊登錄至全域 movers 陣列
    type: 'carriage', // 標記類型為馬車
    mesh: carriageGroup, // 儲存馬車 3D 群組
    waypoints: waypoints, // 儲存路徑點陣列
    targetIndex: 1, // 設定下一個目標路徑點索引
    speed: speed, // 設定行駛速度
    phase: Math.random() * Math.PI * 2, // 設定隨機初始步伐相位
    wheels: wheels // 儲存四個車輪參考以進行滾動旋轉
  }); // 結束 movers 物件登錄
} // 結束 createCarriage 函式


// 判斷指定 (x, z) 座標是否位於五塊方形平台或六座石橋的可行走範圍內
function isWalkablePoint(x, z) { // 定義可行走區域檢查函式
  const onP1 = x >= -14.55 && x <= -3.45 && z >= -14.55 && z <= -3.45; // 檢查是否在平台 1（綠色平台）內
  const onP2 = x >= 3.45 && x <= 14.55 && z >= -14.55 && z <= -3.45; // 檢查是否在平台 2（粉色平台）內
  const onP3 = x >= 3.45 && x <= 14.55 && z >= 3.45 && z <= 14.55; // 檢查是否在平台 3（橘色平台）內
  const onP4 = x >= -14.55 && x <= -3.45 && z >= 3.45 && z <= 14.55; // 檢查是否在平台 4（灰色地下城）內
  const onP5 = x >= 21.45 && x <= 32.55 && z >= -14.55 && z <= -3.45; // 檢查是否在平台 5（藍色天空之城）內
  const onB1 = x >= -3.65 && x <= 3.65 && z >= -9.95 && z <= -8.05; // 檢查是否在平台 1 與 2 連接石橋上
  const onB2 = x >= 8.05 && x <= 9.95 && z >= -3.65 && z <= 3.65; // 檢查是否在平台 2 與 3 連接石橋上
  const diagU = (x + z) * Math.SQRT1_2; // 計算斜向石橋的沿橋方向投影距離
  const diagD = Math.abs(x - z) * Math.SQRT1_2; // 計算斜向石橋的垂直中心線距離
  const onB3 = diagU >= -5.1 && diagU <= 5.1 && diagD <= 0.95; // 檢查是否在平台 1 與 3 斜向石橋上
  const onB4 = x >= -9.95 && x <= -8.05 && z >= -3.65 && z <= 3.65; // 檢查是否在綠色平台與地下城連接石橋上
  const onB5 = x >= -3.65 && x <= 3.65 && z >= 8.05 && z <= 9.95; // 檢查是否在地下城與橘色平台連接石橋上
  const onB6 = x >= 14.35 && x <= 21.65 && z >= -9.95 && z <= -8.05; // 檢查是否在粉色平台與天空之城連接石橋上
  return onP1 || onP2 || onP3 || onP4 || onP5 || onB1 || onB2 || onB3 || onB4 || onB5 || onB6; // 只要位於任一平台或石橋內即為可行走
} // 結束 isWalkablePoint 函式

// 取得指定 (x, z) 位置對應的平台或石橋表面高度
function getSurfaceY(x, z) { // 定義取得地面高度函式
  const onP1 = Math.abs(x + 9) <= 6 && Math.abs(z + 9) <= 6; // 判斷是否在平台 1
  const onP2 = Math.abs(x - 9) <= 6 && Math.abs(z + 9) <= 6; // 判斷是否在平台 2
  const onP3 = Math.abs(x - 9) <= 6 && Math.abs(z - 9) <= 6; // 判斷是否在平台 3
  const onP4 = Math.abs(x + 9) <= 6 && Math.abs(z - 9) <= 6; // 判斷是否在平台 4（灰色地下城）
  const onP5 = Math.abs(x - 27) <= 6 && Math.abs(z + 9) <= 6; // 判斷是否在平台 5（藍色天空之城）
  return (onP1 || onP2 || onP3 || onP4 || onP5) ? 0.75 : 0.92; // 平台上為 0.75，拱橋上微微抬高至 0.92
} // 結束 getSurfaceY 函式

// 解析玩家與所有樹木、建築障礙物的碰撞，並計算沿邊緣平滑滑出的位置
function resolvePlayerObstacles(pos, playerRadius) { // 定義障礙物沿邊滑動碰撞解析函式
  obstacles.forEach((obs) => { // 逐一檢查所有障礙物
    if (obs.type === 'circle') { // 若為圓形障礙物（樹木、路燈、靜止 NPC）
      const dx = pos.x - obs.x; // 計算 X 軸距離差
      const dz = pos.z - obs.z; // 計算 Z 軸距離差
      const dist = Math.hypot(dx, dz); // 計算水平距離
      const minDist = playerRadius + obs.r; // 計算最小允許距離
      if (dist < minDist) { // 若發生重疊碰撞
        const nx = dist > 0.0001 ? dx / dist : 1; // 計算推離法線 X 分量
        const nz = dist > 0.0001 ? dz / dist : 0; // 計算推離法線 Z 分量
        pos.x = obs.x + nx * minDist; // 沿圓周切線方向推出實現沿邊滑行
        pos.z = obs.z + nz * minDist; // 更新推出後的 Z 座標
      } // 結束圓形重疊判斷
    } else if (obs.type === 'box') { // 若為矩形障礙物（建築、城堡、教堂、鐘、長椅）
      const cosA = Math.cos(-obs.rotY); // 計算逆向旋轉餘弦值轉換至建築局部座標
      const sinA = Math.sin(-obs.rotY); // 計算逆向旋轉正弦值
      const relX = pos.x - obs.x; // 相對障礙物中心 X
      const relZ = pos.z - obs.z; // 相對障礙物中心 Z
      const localX = relX * cosA - relZ * sinA; // 局部 X 座標
      const localZ = relX * sinA + relZ * cosA; // 局部 Z 座標

      const clampedX = Math.max(-obs.halfW, Math.min(obs.halfW, localX)); // 夾取矩形邊界上最近點的 X
      const clampedZ = Math.max(-obs.halfD, Math.min(obs.halfD, localZ)); // 夾取矩形邊界上最近點的 Z
      const diffX = localX - clampedX; // 局部 X 軸穿透距離
      const diffZ = localZ - clampedZ; // 局部 Z 軸穿透距離
      const distSq = diffX * diffX + diffZ * diffZ; // 計算距離平方

      if (distSq < playerRadius * playerRadius) { // 若玩家半徑碰觸或進入矩形範圍
        let pushLX = localX; // 初始化推出後的局部 X
        let pushLZ = localZ; // 初始化推出後的局部 Z
        if (distSq > 0.00001) { // 若中心在矩形外側但半徑碰觸邊緣
          const d = Math.sqrt(distSq); // 取得實際距離
          pushLX = clampedX + (diffX / d) * playerRadius; // 沿法線方向推至安全邊緣
          pushLZ = clampedZ + (diffZ / d) * playerRadius; // 實現順著牆邊滑過效果
        } else { // 若中心已進入矩形內部則往最近邊界推出
          const penX = obs.halfW - Math.abs(localX); // 距離左右邊界的穿透量
          const penZ = obs.halfD - Math.abs(localZ); // 距離前後邊界的穿透量
          if (penX < penZ) { // 往較近的左右邊推出
            pushLX = (localX >= 0 ? 1 : -1) * (obs.halfW + playerRadius); // 推出至左或右外側
          } else { // 往較近的前後邊推出
            pushLZ = (localZ >= 0 ? 1 : -1) * (obs.halfD + playerRadius); // 推出至前或後外側
          } // 結束最近邊判斷
        } // 結束內外判斷

        const wCos = Math.cos(obs.rotY); // 轉回世界座標的餘弦值
        const wSin = Math.sin(obs.rotY); // 轉回世界座標的正弦值
        pos.x = obs.x + (pushLX * wCos - pushLZ * wSin); // 更新世界 X 座標
        pos.z = obs.z + (pushLX * wSin + pushLZ * wCos); // 更新世界 Z 座標
      } // 結束矩形碰撞判斷
    } // 結束障礙物類型判斷
  }); // 結束障礙物檢查迴圈
} // 結束 resolvePlayerObstacles 函式

// 建立玩家頭頂懸浮暱稱標籤的 Sprite 函式
function createNameTagSprite(nickname) { // 定義建立暱稱標籤的函式
  const canvas = document.createElement('canvas'); // 建立離屏 Canvas
  canvas.width = 256; // 設定畫布寬度
  canvas.height = 64; // 設定畫布高度
  const ctx = canvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = 'rgba(30, 41, 59, 0.78)'; // 設定深藍灰半透明圓角底色
  ctx.beginPath(); // 開始繪製圓角矩形
  ctx.roundRect(16, 10, 224, 44, 22); // 繪製膠囊形背景框
  ctx.fill(); // 填滿背景

  ctx.font = 'bold 26px sans-serif'; // 設定粗體字型
  ctx.fillStyle = '#ffffff'; // 設定純白色文字
  ctx.textAlign = 'center'; // 文字水平置中
  ctx.textBaseline = 'middle'; // 文字垂直置中
  ctx.fillText(nickname, 128, 33); // 繪製玩家輸入的暱稱

  const tex = new THREE.CanvasTexture(canvas); // 轉換為 Three.js 貼圖
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true }); // 建立透明精靈材質
  const sprite = new THREE.Sprite(mat); // 建立永遠面向攝影機的 Sprite
  sprite.scale.set(1.6, 0.4, 1); // 設定標籤大小
  sprite.position.set(0, 1.62, 0); // 懸浮於玩家頭頂上方
  return sprite; // 回傳暱稱標籤 Sprite
} // 結束 createNameTagSprite 函式

// 建立可愛低多邊形隨行小狗寵物的函式
function createPet() { // 定義建立隨行寵物的函式
  const pet = new THREE.Group(); // 建立寵物群組
  const furMat = new THREE.MeshLambertMaterial({ color: 0xf4c88c, flatShading: true }); // 建立暖奶油金毛材質
  const earMat = new THREE.MeshLambertMaterial({ color: 0x9c6238, flatShading: true }); // 建立深棕垂耳與尾巴材質
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 }); // 建立黑亮眼睛與鼻子材質

  const body = createCapsulePart(0.11, 0.22, furMat); // 建立寵物膠囊身體
  body.rotation.x = Math.PI * 0.5; // 橫放成水平身體
  body.position.set(0, 0.22, 0); // 設定身體高度
  pet.add(body); // 加入寵物群組

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), furMat); // 建立圓滾滾寵物頭部
  head.position.set(0, 0.34, 0.16); // 放置於身體前方
  head.castShadow = true; // 開啟陰影投射
  pet.add(head); // 加入寵物群組

  [-0.12, 0.12].forEach((ex) => { // 加上左右可愛垂耳與眼睛
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.06), earMat); // 棕色垂耳
    ear.position.set(ex, 0.33, 0.14); // 貼於頭部兩側
    ear.rotation.z = ex < 0 ? 0.25 : -0.25; // 微向外垂下
    pet.add(ear); // 加入群組

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat); // 圓亮眼睛
    eye.position.set(ex * 0.48, 0.36, 0.285); // 貼於臉部前方
    pet.add(eye); // 加入群組
  }); // 結束耳朵眼睛迴圈

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat); // 建立可愛小黑鼻
  nose.position.set(0, 0.32, 0.3); // 放置於臉部正前方
  pet.add(nose); // 加入群組

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 6), earMat); // 建立翹起的小尾巴
  tail.position.set(0, 0.3, -0.2); // 放置於身體後方
  tail.rotation.x = -0.6; // 向上翹起
  pet.add(tail); // 加入群組
  pet.userData.tail = tail; // 儲存尾巴參考以進行搖尾巴動畫

  [[-0.07, 0.1], [0.07, 0.1], [-0.07, -0.1], [0.07, -0.1]].forEach(([lx, lz]) => { // 建立四隻小短腿
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.14, 6), furMat); // 小短腿
    leg.position.set(lx, 0.07, lz); // 貼近地面
    leg.castShadow = true; // 開啟陰影投射
    pet.add(leg); // 加入群組
  }); // 結束小短腿迴圈

  return pet; // 回傳寵物群組
} // 結束 createPet 函式

// 依據設定視窗的參數建立玩家角色（上衣顏色、頭髮顏色、背包、寵物與頭頂暱稱）
function createPlayerCharacter(scene, config) { // 定義建立玩家角色的函式
  if (playerMesh) scene.remove(playerMesh); // 若先前已有玩家角色則先移除
  if (playerPet) { // 若先前已有寵物則先移除
    scene.remove(playerPet); // 從場景移除寵物
    playerPet = null; // 清空寵物參考
  } // 結束舊寵物清理

  playerMesh = makeChibi({ // 呼叫 makeChibi 建立玩家角色（短髮、長褲，搭配玩家選擇的衣色與髮色）
    outfitColor: config.shirtColor, // 套用玩家選擇的上衣與帽子顏色
    hairColor: config.hairColor, // 套用玩家選擇的頭髮顏色
    hairStyle: 'short', // 採用俐落短髮造型
    pantsStyle: 'long' // 採用長褲造型
  }); // 結束 makeChibi 呼叫

  if (config.hasBackpack) { // 若玩家勾選了背背包
    const packGroup = new THREE.Group(); // 建立背包群組
    const packMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b, flatShading: true }); // 建立暖棕色帆布背包材質
    const flapMat = new THREE.MeshLambertMaterial({ color: 0x6b4423, flatShading: true }); // 建立深棕色背包蓋材質

    const packBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.14), packMat); // 背包主袋體
    packBody.position.set(0, 0.62, -0.2); // 貼於玩家背部
    packBody.castShadow = true; // 開啟陰影投射
    packGroup.add(packBody); // 加入背包群組

    const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 0.15), flapMat); // 背包頂蓋
    packFlap.position.set(0, 0.76, -0.2); // 蓋於背包上方
    packGroup.add(packFlap); // 加入背包群組

    playerMesh.add(packGroup); // 將背包掛到玩家身上
  } // 結束背包判斷

  const nameTag = createNameTagSprite(config.nickname || '冒險者'); // 建立玩家頭頂的暱稱標籤
  playerMesh.add(nameTag); // 將暱稱標籤加入玩家角色

  const prevPos = config.keepPos ? config.keepPos.clone() : new THREE.Vector3(-8.5, 0.75, -8.5); // 若為修改設定則保留原本座標，否則出生於綠色平台
  playerMesh.position.copy(prevPos); // 設定玩家座標
  if (config.keepRotY !== undefined) playerMesh.rotation.y = config.keepRotY; // 保留原本朝向角度
  scene.add(playerMesh); // 將玩家角色加入場景

  if (!playerTargetMarker) { // 若尚未建立點擊目的地提示圓環則建立
    const markerGeo = new THREE.RingGeometry(0.22, 0.32, 24); // 建立圓環幾何體
    const markerMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }); // 建立亮綠色半透明材質
    playerTargetMarker = new THREE.Mesh(markerGeo, markerMat); // 建立目標提示圓環
    playerTargetMarker.rotation.x = -Math.PI * 0.5; // 平貼地面
    playerTargetMarker.visible = false; // 尚未點擊移動前先隱藏
    scene.add(playerTargetMarker); // 加入場景
  } // 結束提示圓環建立

  if (config.hasPet) { // 若玩家勾選了帶著寵物
    playerPet = createPet(); // 建立可愛隨行小狗寵物
    playerPet.position.set(prevPos.x - 0.85, prevPos.y, prevPos.z + 0.65); // 放置於玩家身旁
    scene.add(playerPet); // 將寵物加入場景
  } // 結束寵物判斷
} // 結束 createPlayerCharacter 函式

// 判斷目前座標所屬的平台代號（若在橋上則回傳 null）
function getPlatformKeyAt(x, z) { // 定義取得所屬平台代號的函式
  if (x >= -15 && x <= -3 && z >= -15 && z <= -3) return 'P1'; // 綠色集市平台
  if (x >= 3 && x <= 15 && z >= -15 && z <= -3) return 'P2'; // 粉色城堡平台
  if (x >= 3 && x <= 15 && z >= 3 && z <= 15) return 'P3'; // 橘色教堂平台
  if (x >= -15 && x <= -3 && z >= 3 && z <= 15) return 'P4'; // 灰色地下城平台
  if (x >= 21 && x <= 33 && z >= -15 && z <= -3) return 'P5'; // 藍色天空之城平台
  return null; // 若在石橋上則回傳 null
} // 結束 getPlatformKeyAt 函式

// 尋找距離目前位置最近的平台代號（當玩家位於石橋上時使用）
function getNearestPlatformKey(x, z) { // 定義尋找最近平台的函式
  const centers = { // 定義 5 座平台的中心座標
    P1: { x: -9, z: -9 }, // 集市中心
    P2: { x: 9, z: -9 }, // 城堡中心
    P3: { x: 9, z: 9 }, // 教堂中心
    P4: { x: -9, z: 9 }, // 地下城中心
    P5: { x: 27, z: -9 } // 天空之城中心
  }; // 結束中心座標定義
  let bestKey = 'P1'; // 預設最近平台為 P1
  let bestDist = Infinity; // 初始化最短距離
  Object.keys(centers).forEach((k) => { // 逐一計算距離
    const d = Math.hypot(x - centers[k].x, z - centers[k].z); // 計算水平距離
    if (d < bestDist) { // 若更近則更新
      bestDist = d; // 更新最短距離
      bestKey = k; // 更新最近平台代號
    } // 結束距離比較
  }); // 結束平台迴圈
  return bestKey; // 回傳最近平台代號
} // 結束 getNearestPlatformKey 函式

// 計算跨平台過橋的路徑點佇列，確保點擊膠囊標籤時角色能順利過橋走過去
function buildCrossPlatformPath(startX, startZ, destX, destZ) { // 定義跨平台路徑規劃函式
  const startKey = getPlatformKeyAt(startX, startZ) || getNearestPlatformKey(startX, startZ); // 取得起點平台
  const endKey = getPlatformKeyAt(destX, destZ); // 取得終點平台
  if (!endKey || startKey === endKey) { // 若在同一座平台上則直接直線前往
    return [new THREE.Vector3(destX, getSurfaceY(destX, destZ), destZ)]; // 回傳單一終點
  } // 結束同平台判斷

  const bridgeMap = { // 定義 5 座平台之間的石橋連接與橋口安全座標
    'P1-P2': [{ x: -3.2, z: -9 }, { x: 3.2, z: -9 }], // P1 往 P2 橋口
    'P2-P1': [{ x: 3.2, z: -9 }, { x: -3.2, z: -9 }], // P2 往 P1 橋口
    'P2-P3': [{ x: 9, z: -3.2 }, { x: 9, z: 3.2 }], // P2 往 P3 橋口
    'P3-P2': [{ x: 9, z: 3.2 }, { x: 9, z: -3.2 }], // P3 往 P2 橋口
    'P1-P3': [{ x: -3.4, z: -3.4 }, { x: 3.4, z: 3.4 }], // P1 往 P3 斜橋口
    'P3-P1': [{ x: 3.4, z: 3.4 }, { x: -3.4, z: -3.4 }], // P3 往 P1 斜橋口
    'P1-P4': [{ x: -9, z: -3.2 }, { x: -9, z: 3.2 }], // P1 往 P4 橋口
    'P4-P1': [{ x: -9, z: 3.2 }, { x: -9, z: -3.2 }], // P4 往 P1 橋口
    'P4-P3': [{ x: -3.2, z: 9 }, { x: 3.2, z: 9 }], // P4 往 P3 橋口
    'P3-P4': [{ x: 3.2, z: 9 }, { x: -3.2, z: 9 }], // P3 往 P4 橋口
    'P2-P5': [{ x: 14.8, z: -9 }, { x: 21.2, z: -9 }], // P2 往 P5 橋口
    'P5-P2': [{ x: 21.2, z: -9 }, { x: 14.8, z: -9 }] // P5 往 P2 橋口
  }; // 結束石橋連接表

  const neighbors = { // 定義平台鄰接圖用於廣度優先搜尋
    P1: ['P2', 'P3', 'P4'], // P1 相鄰平台
    P2: ['P1', 'P3', 'P5'], // P2 相鄰平台
    P3: ['P1', 'P2', 'P4'], // P3 相鄰平台
    P4: ['P1', 'P3'], // P4 相鄰平台
    P5: ['P2'] // P5 相鄰平台
  }; // 結束鄰接表

  const queue = [[startKey]]; // 初始化 BFS 佇列
  const visited = new Set([startKey]); // 記錄已拜訪平台
  let foundChain = [startKey, endKey]; // 預設路徑鏈
  while (queue.length > 0) { // 執行 BFS 尋找最短平台路徑
    const path = queue.shift(); // 取出目前路徑
    const curr = path[path.length - 1]; // 取得末端平台
    if (curr === endKey) { // 若抵達終點平台
      foundChain = path; // 儲存最短平台序列
      break; // 跳出迴圈
    } // 結束抵達判斷
    (neighbors[curr] || []).forEach((nxt) => { // 展開相鄰平台
      if (!visited.has(nxt)) { // 若尚未拜訪
        visited.add(nxt); // 標記已拜訪
        queue.push(path.concat([nxt])); // 加入佇列
      } // 結束未拜訪判斷
    }); // 結束鄰居展開
  } // 結束 BFS 迴圈

  const waypoints = []; // 建立 3D 路徑點陣列
  const safeHub = { // 定義各平台中央安全轉折點避免經過建築障礙物
    P1: { x: -7.5, z: -6.5 }, // 集市開闊點
    P2: { x: 8.5, z: -6.5 }, // 城堡前開闊點
    P3: { x: 8.5, z: 6.5 }, // 教堂前開闊點
    P4: { x: -8.5, z: 6.5 }, // 地下城開闊點
    P5: { x: 26.0, z: -6.5 } // 天空之城開闊點
  }; // 結束安全轉折點定義
  for (let i = 0; i < foundChain.length - 1; i++) { // 依序加入每段石橋兩端路徑點
    const a = foundChain[i]; // 起點平台
    const b = foundChain[i + 1]; // 下一座平台
    if (i > 0) waypoints.push(new THREE.Vector3(safeHub[a].x, 0.75, safeHub[a].z)); // 中繼平台先走進開闊區再轉向下一座橋
    const edge = bridgeMap[a + '-' + b]; // 取得兩平台之間的橋口座標
    if (edge) { // 若有定義橋口座標
      edge.forEach((pt) => waypoints.push(new THREE.Vector3(pt.x, getSurfaceY(pt.x, pt.z), pt.z))); // 加入橋頭與橋尾路徑點
    } // 結束橋口檢查
  } // 結束橋段迴圈
  waypoints.push(new THREE.Vector3(destX, getSurfaceY(destX, destZ), destZ)); // 最後加入最終目標點
  return waypoints; // 回傳完整路徑點佇列
} // 結束 buildCrossPlatformPath 函式

// 讓玩家走到指定集章點平台角色身旁（點擊白色膠囊標籤時呼叫）
function navigatePlayerToStation(stationId) { // 定義導航至集章點的函式
  if (!playerMesh) return; // 若玩家尚未建立則返回
  const station = stampStations.find((s) => s.id === stationId); // 尋找對應的集章點資料
  if (!station) return; // 若找不到則返回
  station.cooldown = false; // 主動點擊標籤前往時重置冷卻，確保抵達即可對話
  playerWaypoints = buildCrossPlatformPath(playerMesh.position.x, playerMesh.position.z, station.walkX, station.walkZ); // 規劃跨平台路徑
  playerTarget = playerWaypoints.shift(); // 取出第一個路徑點作為目前移動目標
  if (playerTargetMarker) { // 在最終目的地顯示提示圓環
    playerTargetMarker.position.set(station.walkX, getSurfaceY(station.walkX, station.walkZ) + 0.03, station.walkZ); // 放置於集章點停靠位置
    playerTargetMarker.visible = true; // 設為可見
  } // 結束提示圓環更新
} // 結束 navigatePlayerToStation 函式

// 將指定集章點標記為已蓋章，並把平台角色下方圓圈改為綠色
function markStationStamped(stationId, isFirstTry = true) { // 定義蓋章與變綠函式
  const station = stampStations.find((s) => s.id === stationId); // 尋找對應集章點
  if (!station) return; // 若找不到則返回
  station.stamped = true; // 標記為已完成蓋章
  if (isFirstTry && !station.attempted) station.firstTryStamped = true; // 若首次作答即答對則記錄第一次答對
  if (station.npcGroup && station.npcGroup.userData) { // 檢查角色群組是否有儲存底圓參考
    const { circleFill, circleBorder } = station.npcGroup.userData; // 取得底圓與外框網格
    if (circleFill && circleFill.material) circleFill.material.color.setHex(0x86efac); // 將腳下圓形改為淺綠色（保持 50% 透明）
    if (circleBorder && circleBorder.material) circleBorder.material.color.setHex(0x16a34a); // 將腳下框線改為鮮明綠色
  } // 結束圓圈變色檢查
} // 結束 markStationStamped 函式

// 當老師重置局數時，清空本地所有集章點狀態並將角色腳下圓圈恢復藍色
function resetAllStampsLocal() { // 定義重置本地集章狀態函式
  stampStations.forEach((station) => { // 逐一重置 5 個集章點
    station.stamped = false; // 清除已蓋章狀態
    station.attempted = false; // 清除曾答錯紀錄
    station.firstTryStamped = false; // 清除首次答對紀錄
    station.cooldown = false; // 清除碰觸冷卻
    if (station.npcGroup && station.npcGroup.userData) { // 恢復角色腳下底圓為藍色
      const { circleFill, circleBorder } = station.npcGroup.userData; // 取得底圓與外框網格
      if (circleFill && circleFill.material) circleFill.material.color.setHex(0x87cefa); // 恢復淺藍色底圓
      if (circleBorder && circleBorder.material) circleBorder.material.color.setHex(0x1e6fd9); // 恢復藍色外框線
    } // 結束圓圈恢復檢查
  }); // 結束集章點重置迴圈
} // 結束 resetAllStampsLocal 函式

// 依據伺服器廣播的 players 清單同步建立、更新或移除其他在線玩家的 3D 角色
function syncRemotePlayers(sceneRef, playersList, mySocketId) { // 定義同步遠端玩家 3D 角色的函式
  if (!sceneRef || !Array.isArray(playersList)) return; // 若場景或清單無效則返回
  const activeIds = new Set(); // 記錄本次仍留在線上的其他玩家 ID

  playersList.forEach((p) => { // 逐一處理伺服器送來的每位玩家位置資料
    if (!p || !p.id || p.id === mySocketId) return; // 略過自己或無效資料
    activeIds.add(p.id); // 加入在線集合

    let entry = remotePlayers.get(p.id); // 檢查是否已建立過該玩家的 3D 模型
    const charColor = REMOTE_CHAR_COLORS[Math.abs(p.characterId || 0) % REMOTE_CHAR_COLORS.length]; // 依角色編號取得對應顏色
    if (!entry) { // 若為新加入的其他玩家則建立其 3D 公仔角色與頭頂暱稱
      const mesh = makeChibi({ outfitColor: charColor, hairStyle: 'short', pantsStyle: 'long' }); // 建立遠端玩家公仔
      const nameTag = createNameTagSprite(p.nickname || '冒險者'); // 建立遠端玩家頭頂暱稱標籤
      mesh.add(nameTag); // 將暱稱標籤掛到頭頂
      const startY = getSurfaceY(p.x, p.z); // 計算所處地面高度
      mesh.position.set(p.x, startY, p.z); // 設定初始 3D 座標
      mesh.rotation.y = p.facing || 0; // 設定初始面向角度
      sceneRef.add(mesh); // 加入 3D 場景中顯示

      entry = { // 建立遠端玩家追蹤物件
        mesh: mesh, // 儲存 3D 模型群組
        nameTag: nameTag, // 儲存暱稱標籤以便改名時更新
        nickname: p.nickname, // 記錄目前暱稱
        characterId: p.characterId, // 記錄目前角色編號
        targetX: p.x, // 目標 X 座標
        targetZ: p.z, // 目標 Z 座標
        targetFacing: p.facing || 0, // 目標面向角度
        phase: 0 // 行走擺動動畫相位
      }; // 結束物件建立
      remotePlayers.set(p.id, entry); // 登錄至遠端玩家 Map
    } else { // 若該玩家已在場景中則更新目標位置與暱稱
      entry.targetX = p.x; // 更新目標 X 座標
      entry.targetZ = p.z; // 更新目標 Z 座標
      entry.targetFacing = p.facing || 0; // 更新目標面向角度
      if (p.nickname && p.nickname !== entry.nickname) { // 若該玩家修改了暱稱
        entry.nickname = p.nickname; // 更新紀錄的暱稱
        entry.mesh.remove(entry.nameTag); // 移除舊暱稱標籤
        entry.nameTag = createNameTagSprite(p.nickname); // 建立新暱稱標籤
        entry.mesh.add(entry.nameTag); // 掛上新暱稱標籤
      } // 結束暱稱更新檢查
    } // 結束新建或更新判斷
  }); // 結束玩家清單迴圈

  Array.from(remotePlayers.keys()).forEach((id) => { // 清理已離線玩家的 3D 模型
    if (!activeIds.has(id)) { // 若該玩家已不在本次伺服器清單中
      const oldEntry = remotePlayers.get(id); // 取得舊模型資料
      if (oldEntry && oldEntry.mesh) sceneRef.remove(oldEntry.mesh); // 從 3D 場景移除模型
      remotePlayers.delete(id); // 從 Map 中刪除
    } // 結束離線判斷
  }); // 結束清理迴圈
} // 結束 syncRemotePlayers 函式

// 每幀平滑插值移動所有遠端玩家位置並播放行走擺手擺腳動畫
function updateRemotePlayers(deltaTime) { // 定義更新遠端玩家平滑移動動畫的函式
  const alpha = 1 - Math.exp(-12 * deltaTime); // 計算指數平滑插值係數
  remotePlayers.forEach((entry) => { // 逐一更新每位在線的遠端玩家
    const pos = entry.mesh.position; // 取得目前 3D 座標
    const dx = entry.targetX - pos.x; // 計算 X 軸剩餘距離
    const dz = entry.targetZ - pos.z; // 計算 Z 軸剩餘距離
    const dist = Math.hypot(dx, dz); // 計算水平移動距離

    pos.x += dx * alpha; // 平滑插值更新 X 座標
    pos.z += dz * alpha; // 平滑插值更新 Z 座標
    pos.y = getSurfaceY(pos.x, pos.z); // 貼合所在平台或石橋高度

    let angleDiff = entry.targetFacing - entry.mesh.rotation.y; // 計算面向角度差
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2; // 正規化至 -PI ~ PI
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2; // 正規化至 -PI ~ PI
    entry.mesh.rotation.y += angleDiff * alpha; // 平滑轉向目標面向

    if (dist > 0.04) { // 若該玩家正在移動中
      entry.phase += deltaTime * 14; // 推進走路擺動相位
      animateWalk(entry.mesh, entry.phase); // 播放擺手擺腳動畫
    } else if (entry.mesh.userData && entry.mesh.userData.leftLegJoint) { // 若已停下則平滑恢復站姿
      const joints = entry.mesh.userData; // 取得關節參考
      joints.leftLegJoint.rotation.x *= 0.8; // 左腿歸位
      joints.rightLegJoint.rotation.x *= 0.8; // 右腿歸位
      joints.leftArmJoint.rotation.x *= 0.8; // 左手歸位
      joints.rightArmJoint.rotation.x *= 0.8; // 右手歸位
    } // 結束移動動畫判斷
  }); // 結束遠端玩家更新迴圈
} // 結束 updateRemotePlayers 函式

// 設定玩家點擊螢幕後的移動目標座標
function setPlayerDestination(point) { // 定義設定玩家目標點的函式
  if (!playerMesh) return; // 若玩家尚未建立則返回
  if (!isWalkablePoint(point.x, point.z)) return; // 確保目標點必須位於平台或石橋上
  playerWaypoints = buildCrossPlatformPath(playerMesh.position.x, playerMesh.position.z, point.x, point.z); // 自動規劃同平台直線或跨平台過橋路徑
  playerTarget = playerWaypoints.shift(); // 取出第一個目標點
  if (playerTargetMarker) { // 顯示地面目標圓環提示
    playerTargetMarker.position.set(point.x, getSurfaceY(point.x, point.z) + 0.03, point.z); // 放置於點擊位置
    playerTargetMarker.visible = true; // 設為可見
  } // 結束提示圓環更新
} // 結束 setPlayerDestination 函式

// 每幀更新玩家移動、障礙物沿邊滑行與寵物跟隨的函式
function updatePlayer(deltaTime, elapsedTime) { // 定義更新玩家與寵物的函式
  if (!playerMesh) return; // 若玩家尚未生成則直接返回

  if (playerTarget) { // 若目前有目標位置需要移動
    const pos = playerMesh.position; // 取得玩家目前座標
    const dx = playerTarget.x - pos.x; // 計算 X 軸距離差
    const dz = playerTarget.z - pos.z; // 計算 Z 軸距離差
    const dist = Math.hypot(dx, dz); // 計算水平距離

    if (dist < 0.18) { // 若已抵達目前路徑目標點附近
      if (playerWaypoints.length > 0) { // 若佇列中還有下一個過橋或平台路徑點
        playerTarget = playerWaypoints.shift(); // 切換至下一個路徑點繼續前進
      } else { // 若已抵達最終目的地
        playerTarget = null; // 清除目標點停止移動
        if (playerTargetMarker) playerTargetMarker.visible = false; // 隱藏目標提示圓環
      } // 結束佇列檢查
    } else { // 若尚未抵達則朝目標點移動並處理碰撞滑行
      const speed = 4.2; // 設定玩家行走速度
      const step = Math.min(speed * deltaTime, dist); // 計算這一幀移動步長
      const dirX = dx / dist; // 單位方向 X
      const dirZ = dz / dist; // 單位方向 Z

      const candidate = pos.clone(); // 複製目前位置準備測試新座標
      candidate.x += dirX * step; // 嘗試更新 X 座標
      candidate.z += dirZ * step; // 嘗試更新 Z 座標

      resolvePlayerObstacles(candidate, 0.36); // 解析樹木與建築碰撞並沿邊滑出

      if (isWalkablePoint(candidate.x, candidate.z)) { // 若滑出後仍在平台或橋上
        pos.x = candidate.x; // 套用新 X 座標
        pos.z = candidate.z; // 套用新 Z 座標
      } else { // 若單步斜走會超出平台邊界，改以 X 與 Z 軸分開嘗試沿平台邊緣滑行
        const tryX = new THREE.Vector3(candidate.x, pos.y, pos.z); // 僅測試 X 軸移動
        resolvePlayerObstacles(tryX, 0.36); // 解析 X 軸碰撞
        if (isWalkablePoint(tryX.x, tryX.z)) pos.x = tryX.x; // 若可走則更新 X

        const tryZ = new THREE.Vector3(pos.x, pos.y, candidate.z); // 僅測試 Z 軸移動
        resolvePlayerObstacles(tryZ, 0.36); // 解析 Z 軸碰撞
        if (isWalkablePoint(tryZ.x, tryZ.z)) pos.z = tryZ.z; // 若可走則更新 Z
      } // 結束可行走邊界檢查

      pos.y = getSurfaceY(pos.x, pos.z); // 依目前位置更新貼合平台或拱橋表面高度
      playerMesh.rotation.y = Math.atan2(dirX, dirZ); // 讓玩家轉向面對前進方向
      playerPhase += deltaTime * speed * 3.5; // 推進走路擺動相位
      animateWalk(playerMesh, playerPhase); // 呼叫 animateWalk 擺動玩家手腳
    } // 結束移動中判斷
  } else { // 若玩家處於站立靜止狀態
    const joints = playerMesh.userData; // 取得關節參考
    if (joints.leftLegJoint) { // 平滑將手腳歸零恢復站姿
      joints.leftLegJoint.rotation.x *= 0.8; // 左腿歸位
      joints.rightLegJoint.rotation.x *= 0.8; // 右腿歸位
      joints.leftArmJoint.rotation.x *= 0.8; // 左手歸位
      joints.rightArmJoint.rotation.x *= 0.8; // 右手歸位
    } // 結束站姿歸位
  } // 結束玩家移動判斷

  const curP = playerMesh.position; // 取得玩家目前座標以偵測是否碰觸平台角色
  const modalActive = typeof isModalOpen !== 'undefined' && isModalOpen; // 檢查目前是否有視窗開啟中
  stampStations.forEach((st) => { // 逐一檢查 5 個平台集章點角色
    const d = Math.hypot(curP.x - st.npcX, curP.z - st.npcZ); // 計算玩家與該平台角色的水平距離
    if (st.cooldown && d > st.contactRadius + 0.65) { // 若玩家已離開該角色一定距離
      st.cooldown = false; // 解除冷卻允許下次碰觸再度對話
    } // 結束冷卻解除判斷
    if (!st.stamped && !st.cooldown && !modalActive && d <= st.contactRadius) { // 若尚未蓋章且碰觸到平台角色
      playerTarget = null; // 立即停下玩家移動
      playerWaypoints = []; // 清空剩餘路徑點
      if (playerTargetMarker) playerTargetMarker.visible = false; // 隱藏目標提示圓環
      st.cooldown = true; // 設定冷卻避免連續重複彈出視窗
      if (typeof openNpcQuizModal === 'function') openNpcQuizModal(st); // 呼叫 sketch.js 開啟角色歡迎對話與數學考題視窗
    } // 結束碰觸觸發判斷
  }); // 結束集章點碰觸檢查迴圈

  if (playerPet) { // 若有隨行寵物則平滑跟隨在玩家身後
    const pPos = playerMesh.position; // 取得玩家座標
    const backX = pPos.x - Math.sin(playerMesh.rotation.y) * 0.95; // 計算玩家身後目標 X
    const backZ = pPos.z - Math.cos(playerMesh.rotation.y) * 0.95; // 計算玩家身後目標 Z
    const petPos = playerPet.position; // 取得寵物目前座標
    const pdx = backX - petPos.x; // 計算距離差 X
    const pdz = backZ - petPos.z; // 計算距離差 Z
    const pDist = Math.hypot(pdx, pdz); // 計算寵物與目標點距離
    if (pDist > 0.25) { // 若距離玩家稍遠則小跑步跟上
      const pStep = Math.min(3.9 * deltaTime, pDist); // 計算跟隨步長
      const nextPetX = petPos.x + (pdx / pDist) * pStep; // 計算下一步 X
      const nextPetZ = petPos.z + (pdz / pDist) * pStep; // 計算下一步 Z
      if (isWalkablePoint(nextPetX, nextPetZ)) { // 確保寵物也只走在平台與橋上
        petPos.x = nextPetX; // 更新寵物 X
        petPos.z = nextPetZ; // 更新寵物 Z
      } // 結束可行走判斷
      petPos.y = getSurfaceY(petPos.x, petPos.z) + Math.abs(Math.sin(elapsedTime * 10)) * 0.05; // 貼合地面並加上輕快小跳躍感
      playerPet.rotation.y = Math.atan2(pdx, pdz); // 寵物轉向面對玩家
    } else { // 停下時貼合地面
      petPos.y = getSurfaceY(petPos.x, petPos.z); // 貼齊平台或橋面
    } // 結束寵物移動判斷
    if (playerPet.userData.tail) { // 讓寵物隨時開心地搖尾巴
      playerPet.userData.tail.rotation.z = Math.sin(elapsedTime * 8.0) * 0.45; // 左右擺動尾巴
    } // 結束搖尾巴動畫
  } // 結束寵物更新
} // 結束 updatePlayer 函式

// 每幀更新場景中所有動態物件（水波紋、揮手公主、行人與馬車）的函式
function updateScene(deltaTime, elapsedTime) { // 定義場景更新函式
  waterStreaks.forEach((item) => { // 更新水面上白色水波紋的緩慢漂浮移動
    item.mesh.position.x = item.baseX + Math.sin(elapsedTime * item.speed) * 1.2; // 讓水波紋輕微來回滑動
  }); // 結束水波紋動畫迴圈

  if (floatingSkyCity) { // 讓天空之城上空的神殿建築輕柔上下懸浮
    floatingSkyCity.position.y = 4.1 + Math.sin(elapsedTime * 1.1) * 0.16; // 緩慢上下浮動營造奇幻漂浮感
  } // 結束天空之城懸浮判斷

  floatingClouds.forEach((cl) => { // 讓空中白雲緩慢左右飄移與上下起伏
    cl.mesh.position.y = cl.baseY + Math.sin(elapsedTime * cl.speed + cl.phase) * 0.18; // 上下微幅浮動
    cl.mesh.position.x = cl.baseX + Math.cos(elapsedTime * cl.speed * 0.6 + cl.phase) * 0.35; // 左右輕柔飄動
  }); // 結束空中白雲動畫迴圈

  if (wavingPrincess && wavingPrincess.userData.rightArmJoint) { // 讓城堡前靜止的公主持續揮手
    wavingPrincess.userData.rightArmJoint.rotation.z = 2.25 + Math.sin(elapsedTime * 5.0) * 0.35; // 舉起右手臂並以 sin 左右來回揮手
  } // 結束公主揮手動畫判斷

  if (wavingPriest && wavingPriest.userData.rightArmJoint) { // 讓橘色平台靜止的神父持續揮手
    wavingPriest.userData.rightArmJoint.rotation.z = 2.25 + Math.sin(elapsedTime * 4.5 + 1.0) * 0.35; // 舉起右手臂並以 sin 左右來回揮手
  } // 結束神父揮手動畫判斷

  if (wavingBoy && wavingBoy.userData.rightArmJoint) { // 讓綠色平台靜止的小男孩持續揮手
    wavingBoy.userData.rightArmJoint.rotation.z = 2.25 + Math.sin(elapsedTime * 5.2 + 2.0) * 0.38; // 舉起右手臂並以 sin 左右來回揮手
  } // 結束小男孩揮手動畫判斷

  if (wavingAngel && wavingAngel.userData.rightArmJoint) { // 讓藍色平台靜止的天使持續揮手
    wavingAngel.userData.rightArmJoint.rotation.z = 2.25 + Math.sin(elapsedTime * 4.8 + 0.5) * 0.35; // 舉起右手臂並以 sin 左右來回揮手
  } // 結束天使揮手動畫判斷

  if (wavingBlacksmith && wavingBlacksmith.userData.rightArmJoint) { // 讓灰色平台靜止的打鐵人揮動拿鐵鎚的手臂揮手
    wavingBlacksmith.userData.rightArmJoint.rotation.z = 2.15 + Math.sin(elapsedTime * 4.2 + 1.5) * 0.35; // 舉起拿鐵鎚的手臂並以 sin 來回揮手
  } // 結束打鐵人揮手動畫判斷

  updatePlayer(deltaTime, elapsedTime); // 更新玩家點擊移動、障礙物沿邊滑動與寵物跟隨
  updateRemotePlayers(deltaTime); // 平滑更新其他在線玩家的 3D 位置與行走動畫

  movers.forEach((mover) => { // 逐一更新每個行人與騎士的位置與動作
    const target = mover.waypoints[mover.targetIndex]; // 取得目前目標路徑點
    const currentPos = mover.mesh.position; // 取得目前 3D 座標
    const toTarget = new THREE.Vector3().subVectors(target, currentPos); // 計算到目標點的向量
    const dist = toTarget.length(); // 計算剩餘距離

    if (dist < 0.15) { // 如果已接近目標點
      mover.targetIndex = (mover.targetIndex + 1) % mover.waypoints.length; // 切換到下一個路徑點
    } else { // 若尚未抵達則繼續前進
      toTarget.normalize(); // 正規化方向向量
      const step = Math.min(mover.speed * deltaTime, dist); // 計算這一幀移動距離
      currentPos.addScaledVector(toTarget, step); // 移動物件位置

      const targetAngle = Math.atan2(toTarget.x, toTarget.z); // 計算面對目標點的 Y 軸旋轉角度
      mover.mesh.rotation.y = targetAngle; // 讓行人或馬車轉向面對前進方向

      const onP1 = Math.abs(currentPos.x + 9) <= 6 && Math.abs(currentPos.z + 9) <= 6; // 判斷是否在平台 1 範圍內
      const onP2 = Math.abs(currentPos.x - 9) <= 6 && Math.abs(currentPos.z + 9) <= 6; // 判斷是否在平台 2 範圍內
      const onP3 = Math.abs(currentPos.x - 9) <= 6 && Math.abs(currentPos.z - 9) <= 6; // 判斷是否在平台 3 範圍內
      if (!onP1 && !onP2 && !onP3) { // 若正在跨越石橋，讓高度微微抬升貼合拱橋曲線
        currentPos.y = 0.92; // 配合石橋微拱橋面抬高高度
      } else { // 若在方形平台上則貼齊平台表面
        currentPos.y = 0.75; // 恢復平台地面高度
      } // 結束橋面高度貼合判斷
    } // 結束位置移動判斷

    mover.phase += deltaTime * mover.speed * 3.5; // 依移動速度推進肢體擺動相位

    if (mover.type === 'pedestrian') { // 如果是走路的行人
      animateWalk(mover.mesh, mover.phase); // 呼叫 animateWalk 讓關節群組上的手腳以 sin 前後擺動
    } else if (mover.type === 'carriage') { // 如果是行駛中的馬車
      animateWalk(mover.mesh, mover.phase); // 呼叫 animateWalk 讓馬的四肢以 sin 前後擺動
      mover.wheels.forEach((w) => { // 讓馬車的四個車輪隨行駛速度滾動
        w.rotation.x += deltaTime * mover.speed * 2.5; // 繞輪軸滾動
      }); // 結束車輪滾動迴圈
    } // 結束類型動畫判斷
  }); // 結束 movers 更新迴圈
} // 結束 updateScene 函式