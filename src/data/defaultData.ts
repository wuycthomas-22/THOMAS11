import { UserProfile, ProjectItem, TimelineItem, SkillItem } from "../types";

export const DEFAULT_PROFILE: UserProfile = {
  name: "吳宥辰",
  school: "台南二中",
  grade: "一年級",
  interests: "程式設計、攝影、機器人",
  bio: "喜歡透過科技與創作解決生活中的問題",
  learningDirection: "探索 AI 應用與嵌入式系統開發",
  currentLearning: "正深入學習 React 前端網頁開發及 Python 演算法",
  futureGoals: "挑戰全國高中生程式競賽，並做出能幫助身邊同學的實用工具",
  avatarUrl: ""
};

export const DEFAULT_PROJECTS: ProjectItem[] = [
  {
    id: "demo-1",
    title: "我的第一個 AI 專題",
    date: "2026-03",
    category: "AI 應用",
    summary: "利用 TensorFlow.js 實現瀏覽器端即時手勢辨識系統。",
    content: "這是一個結合機器學習與前端網頁的專題。透過擷取視訊鏡頭畫面，讓模型即時辨識使用者的手勢，並做出對應的網頁互動反應。\n\n在開發過程中，我深入研究了卷積神經網路（CNN）的概念，以及如何在不依賴後端伺服器的情況下在用戶端即時運算。",
    challenge: "在手機行動裝置上執行模型時，畫面容易發生延遲卡頓，運算資源消耗過大。",
    solution: "透過降低影像輸入解析度至 224x224，並精簡模型神經網路層數，成功將每秒幀數提升至 30 FPS 以上。",
    reflection: "學習到 AI 不僅僅是龐大伺服器端的運算，前端結合邊緣運算同樣能創造極佳的即時互動體驗，也提升了我對模型輕量化的認識。",
    images: [],
    videoUrl: "",
    order: 1
  },
  {
    id: "demo-2",
    title: "機器人避障競賽",
    date: "2025-11",
    category: "機器人",
    summary: "使用 Arduino 控制超音波與紅外線感測器完成自主導航。",
    content: "組裝自走車並撰寫 C++ 韌體程式，讓機器人在複雜的迷宮障礙物環境中，透過即時感測器回傳數值判斷最佳行進路徑並尋找出口。",
    challenge: "硬體馬達左右輪轉速存在物理誤差，導致車輛在直線前進時會逐漸偏向一側。",
    solution: "加入 PID 概念與 PWM 脈衝寬度調變，透過感測器回饋動態微調兩側輪速，達成精準直線行走與平穩轉彎。",
    reflection: "硬體除錯比純軟體更需要耐心與跨領域思維，實體世界的物理誤差往往超出預期，讓我體會到軟硬整合的魅力。",
    images: [],
    videoUrl: "",
    order: 2
  },
  {
    id: "demo-3",
    title: "個人學習歷程網站",
    date: "2026-06",
    category: "網頁開發",
    summary: "從零打造屬於自己的個人學習歷程檔案與管理後台。",
    content: "使用 React、Tailwind CSS 以及 Firebase Firestore 建立具備動態後台維護、圖片壓縮與 Google Drive 影片整合的現代化個人網站。",
    challenge: "如何確保非同步資料載入與離線狀態下，畫面不會發生因 undefined 或網路延遲造成的閃爍或崩潰。",
    solution: "全面加入嚴謹的 Loading 狀態、錯誤容錯處理與預設示範資料機制，並嚴格將前台展示與後台管理隔離。",
    reflection: "體會到完整產品從架構規劃、資料庫設計到前端使用者體驗的全流程成就感，也更深入理解雲端資料庫與權限控制的本質。",
    images: [],
    videoUrl: "",
    order: 3
  }
];

export const DEFAULT_TIMELINE: TimelineItem[] = [
  { id: "t-1", year: "2024", title: "第一次學習程式設計", description: "接觸基礎 C++ 與運算思維邏輯，培養拆解問題的能力。" },
  { id: "t-2", year: "2025", title: "Robot Competition", description: "參加校內機器人競賽與團隊合作完成避障自走車。" },
  { id: "t-3", year: "2026", title: "AI Project", description: "完成個人首個網頁端 AI 辨識應用與模型輕量化研究。" },
  { id: "t-4", year: "2026", title: "Programming Project", description: "獨立開發並部署個人學習歷程網站，實現前後台分離架構。" },
  { id: "t-5", year: "未來", title: "下一個學習目標", description: "挑戰更多跨領域科技創作、專題研究與國際資訊奧林匹亞競賽。" }
];

export const DEFAULT_SKILLS: SkillItem[] = [
  { id: "s-1", name: "程式設計" },
  { id: "s-2", name: "AI" },
  { id: "s-3", name: "機器人" },
  { id: "s-4", name: "攝影" },
  { id: "s-5", name: "簡報設計" },
  { id: "s-6", name: "Arduino" },
  { id: "s-7", name: "Design" },
  { id: "s-8", name: "Research" }
];
