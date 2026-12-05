export type LensCategory = "all" | "local" | "netzero" | "global" | "ten_powers";

export interface ConstellationNode {
  year: number;
  title: string;
  url: string;
  excerpt: string;
}

export interface ConstellationStory {
  id: string;
  title: string;
  subtitle: string;
  campus: "桃園校區" | "台北校區" | "金門分部" | "美國分校" | "跨校區";
  department: string;
  lens: Exclude<LensCategory, "all">;
  status?: "mature" | "incubating";
  track: "express" | "incubating" | "archived";
  temperature: number; // 36 (萌芽) | 38 (發酵) | 40 (準備破殼)
  yearStart: number;
  yearEnd: number;
  griTags: string[];
  starsTags: string[];
  missingPuzzle: string;
  draftExcerpt: string;
  nodes: ConstellationNode[];
}

export const MOCK_CONSTELLATIONS: ConstellationStory[] = [
  {
    id: "taoyuan-solar-campus",
    title: "桃園校區十年綠電走廊：從屋頂光電到碳中和實驗場",
    subtitle: "連續八年校務投資與環境教育內化，打造北台灣山坡地大學節能典範",
    campus: "桃園校區",
    department: "總務處／環境永續中心",
    lens: "netzero",
    track: "express",
    temperature: 40,
    yearStart: 2018,
    yearEnd: 2026,
    griTags: ["GRI 302 能源", "GRI 305 排放"],
    starsTags: ["OP 營運", "AC 課程"],
    missingPuzzle: "已具備完整歷年電表與發電量數據，可直接核對離巢。",
    draftExcerpt:
      "自 2018 年起，桃園校區利用山坡地日照優勢逐步建置屋頂型太陽能板，並於 2022 年將發電監測數據導入通識課程，讓節能減碳從硬體工程轉化為師生日常的環境素養。",
    nodes: [
      { year: 2018, title: "桃園校區首期屋頂太陽能光電系統啟用", url: "https://www.week.mcu.edu.tw/", excerpt: "完成第一棟教學大樓光電板併網，年減碳約 42 公噸。" },
      { year: 2021, title: "智慧電表全面上線，能源數據視覺化", url: "https://www.week.mcu.edu.tw/", excerpt: "結合校務研究資料庫，即時追蹤各館舍尖峰用電。" },
      { year: 2024, title: "綠電數據走入通識課堂，學生設計減碳提案", url: "https://www.week.mcu.edu.tw/", excerpt: "跨院系學生團隊以校園實際用電數據提出空調排程優化。" },
      { year: 2026, title: "二期光電擴建完工，再生能源佔比突破新里程", url: "https://www.week.mcu.edu.tw/", excerpt: "累計減碳突破 380 公噸，正式納入 2026 永續報告書亮點專章。" },
    ],
  },
  {
    id: "taipei-community-design",
    title: "士林老街再生記憶：商設系與在地的七年共學",
    subtitle: "設計專業走出教室，用品牌設計與策展陪伴社區店家轉型",
    campus: "台北校區",
    department: "商業設計學系",
    lens: "local",
    track: "express",
    temperature: 40,
    yearStart: 2019,
    yearEnd: 2026,
    griTags: ["GRI 413 當地社區", "GRI 203 間接經濟衝擊"],
    starsTags: ["AC 課程", "EN 社會參與"],
    missingPuzzle: "已具備社區店家回饋與歷屆作品集，可直接核對離巢。",
    draftExcerpt:
      "台北校區商業設計學系自 2019 年起深耕士林周邊商圈，透過「設計服務學習」課程，七年來協助超過 24 家在地老店重塑品牌識別與永續包裝。",
    nodes: [
      { year: 2019, title: "商設系啟動士林老街文化踏查計畫", url: "https://www.week.mcu.edu.tw/", excerpt: "大二學生分組訪談百年餅舖與傳統工藝職人。" },
      { year: 2022, title: "減塑永續包裝設計獲金點概念設計獎肯定", url: "https://www.week.mcu.edu.tw/", excerpt: "以再生紙漿為在地茶行設計無膠帶禮盒。" },
      { year: 2026, title: "銘傳校友與學生齊放金點設計獎光彩", url: "https://www.week.mcu.edu.tw/57543/", excerpt: "從建築到視覺設計，展現永續與文化傳承創新能量。" },
    ],
  },
  {
    id: "kinmen-island-ecology",
    title: "金門分部藍眼淚與戰地生態守護",
    subtitle: "離島校區的微光行動：海廢再生藝術與生態導覽員培力",
    campus: "金門分部",
    department: "觀光學院／金門分部",
    lens: "netzero",
    track: "incubating",
    temperature: 38,
    yearStart: 2020,
    yearEnd: 2026,
    griTags: ["GRI 304 生物多樣性", "GRI 306 廢棄物"],
    starsTags: ["EN 參與", "OP 營運"],
    missingPuzzle: "只差最後一塊拼圖：請補上 2025–2026 年淨灘累計公斤數與導覽培訓人次。",
    draftExcerpt:
      "金門分部師生結合離島海洋特色，連續六年舉辦海岸淨灘與海廢再生工作坊，並培訓在地生態導覽員。",
    nodes: [
      { year: 2020, title: "金門分部發起「無塑海岸」跨系淨灘行動", url: "https://www.week.mcu.edu.tw/", excerpt: "動員百餘名師生清理慈湖周邊海漂垃圾。" },
      { year: 2023, title: "海廢浮球變身校園公共藝術裝置", url: "https://www.week.mcu.edu.tw/", excerpt: "將廢棄漁具再製為迎賓意象，傳遞循環經濟理念。" },
      { year: 2026, title: "離島永續觀光微學分課程正式開課", url: "https://www.week.mcu.edu.tw/", excerpt: "結合地方創生團隊，建立常態化生態導覽實習。" },
    ],
  },
  {
    id: "us-campus-cross-culture",
    title: "美國分校跨文化永續對話：從密西根出發的全球公民素養",
    subtitle: "海外校區如何將十力教育與聯合國 SDGs 融入跨國學習",
    campus: "美國分校",
    department: "國際學院／美國分校",
    lens: "global",
    track: "incubating",
    temperature: 36,
    yearStart: 2017,
    yearEnd: 2025,
    griTags: ["GRI 404 訓練與教育", "GRI 102 治理"],
    starsTags: ["AC 課程", "PA 規劃與行政"],
    missingPuzzle: "只差最後一塊拼圖：請補上美國分校近三年參與社區志工時數與校友訪談引文。",
    draftExcerpt:
      "銘傳美國分校自創立以來，持續透過雙語文化交流與國際志工服務，培養具備全球視野與永續倫理的跨界人才。",
    nodes: [
      { year: 2017, title: "美國分校結合密西根州立大學社區服務日", url: "https://www.week.mcu.edu.tw/", excerpt: "台灣學生與當地社區共同參與食物銀行志工。" },
      { year: 2021, title: "線上跨國永續論壇連結三校區師生", url: "https://www.week.mcu.edu.tw/", excerpt: "疫情期間透過數位平台共議氣候變遷與大學責任。" },
      { year: 2025, title: "十力教育融合 SDGs 國際認證課程發表", url: "https://www.week.mcu.edu.tw/", excerpt: "建立海外校區永續學習護照制度。" },
    ],
  },
];
