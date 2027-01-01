/* ==========================================================================
   印鉴工坊 · 电子印章生成器
   纯前端 Canvas 渲染：所有印章在浏览器本地实时绘制，无需后端与外部依赖。
   ========================================================================== */
(function () {
  'use strict';

  const TAU = Math.PI * 2;

  /* ========================================================================
     一、基础数据：字体、色板、形制、模板
     ======================================================================== */

  const FONTS = [
    { key: 'hei', name: '黑体', group: '中文印鉴字体', stack: '"SimHei","Heiti SC","STHeiti","Microsoft YaHei",sans-serif' },
    { key: 'song', name: '宋体', group: '中文印鉴字体', stack: '"SimSun","Songti SC","STSong",serif' },
    { key: 'zhongsong', name: '华文中宋', group: '中文印鉴字体', stack: '"STZhongsong","Songti SC","SimSun",serif' },
    { key: 'kai', name: '楷体', group: '中文印鉴字体', stack: '"KaiTi","Kaiti SC","STKaiti","KaiTi_GB2312",serif' },
    { key: 'fangsong', name: '仿宋', group: '中文印鉴字体', stack: '"FangSong","STFangsong","FangSong_GB2312","SimSun",serif' },
    { key: 'yahei', name: '微软雅黑', group: '中文印鉴字体', stack: '"Microsoft YaHei","PingFang SC","Hiragino Sans GB","Heiti SC",sans-serif' },
    { key: 'dengxian', name: '等线', group: '中文印鉴字体', stack: '"DengXian","Microsoft YaHei","PingFang SC",sans-serif' },
    { key: 'lishu', name: '隶书', group: '中文印鉴字体', stack: '"LiSu","STLiti","Baoli SC","KaiTi",serif' },
    { key: 'youyuan', name: '幼圆', group: '中文印鉴字体', stack: '"YouYuan","STYuanti","Yuanti SC","Microsoft YaHei",sans-serif' },
    { key: 'xingkai', name: '华文行楷', group: '中文印鉴字体', stack: '"STXingkai","Xingkai SC","KaiTi",cursive' },
    { key: 'xinwei', name: '华文新魏', group: '中文印鉴字体', stack: '"STXinwei","Weibei SC","KaiTi",serif' },
    { key: 'georgia', name: 'Georgia', group: '西文与数字', stack: 'Georgia,"Times New Roman",serif' },
    { key: 'times', name: 'Times New Roman', group: '西文与数字', stack: '"Times New Roman",Times,serif' },
    { key: 'arial', name: 'Arial', group: '西文与数字', stack: 'Arial,Helvetica,sans-serif' },
    { key: 'impact', name: 'Impact', group: '西文与数字', stack: 'Impact,"Arial Black",sans-serif' }
  ];
  const FONT_MAP = new Map(FONTS.map((f) => [f.key, f]));

  const PALETTES = {
    red: [
      { name: '朱砂红', hex: '#D02B1E' },
      { name: '正红', hex: '#C4161C' },
      { name: '绛红', hex: '#9E1B16' },
      { name: '朱磦', hex: '#DE4B2B' }
    ],
    blue: [
      { name: '印泥蓝', hex: '#1E4F9C' },
      { name: '宝蓝', hex: '#173F9E' },
      { name: '藏青', hex: '#1E3A68' },
      { name: '靛青', hex: '#28598A' }
    ]
  };

  const ORDER_TOP_ARC = { key: 'topArc', label: '顶部环形文字', ph: '单位 / 机构名称', hint: '沿顶部圆弧排列；文字过长会自动缩小适配', max: 48 };

  const STYLES = {
    round: {
      name: '圆形公章',
      tag: '圆章',
      vb: { w: 1000, h: 1000 },
      fields: [
        ORDER_TOP_ARC,
        { key: 'centerText', label: '中心文字（可选）', ph: '如：合同专用章', hint: '位于五角星下方，回车可换行；留空则不显示', max: 20, multiline: true },
        { key: 'bottomArc', label: '底部环形文字', ph: '如：公章、合同专用章', hint: '沿底部圆弧排列，可留空', max: 32 }
      ],
      sizes: [
        { key: 'top', label: '环形主文字', min: 12, max: 160 },
        { key: 'center', label: '中心文字', min: 8, max: 130 },
        { key: 'bottom', label: '底部环字', min: 10, max: 120 }
      ],
      defaults: {
        font: 'hei', weight: 'bold',
        sizes: { top: 76, center: 50, bottom: 58 },
        letterSpacing: 8, borderWidth: 28, borderMin: 2, borderMax: 72,
        innerRing: false, star: true, starSize: 104, starMin: 20, starMax: 200,
        layout: 'horizontal', yin: false, roughness: 30, rotation: 0, opacity: 100
      },
      features: { star: true, innerRing: true, innerRingLabel: '内圈细线', layout: false, yin: true, arc: true }
    },
    double: {
      name: '双圈圆章',
      tag: '双圈',
      vb: { w: 1000, h: 1000 },
      fields: [
        ORDER_TOP_ARC,
        { key: 'centerText', label: '中心文字（可选）', ph: '如：财务专用章', hint: '位于五角星下方，回车可换行；留空则不显示', max: 20, multiline: true },
        { key: 'bottomArc', label: '底部环形文字', ph: '如：FINANCIAL SEAL', hint: '沿底部圆弧排列，可留空', max: 32 }
      ],
      sizes: [
        { key: 'top', label: '环形主文字', min: 10, max: 140 },
        { key: 'center', label: '中心文字', min: 8, max: 120 },
        { key: 'bottom', label: '底部环字', min: 8, max: 100 }
      ],
      defaults: {
        font: 'hei', weight: 'bold',
        sizes: { top: 68, center: 46, bottom: 34 },
        letterSpacing: 6, borderWidth: 22, borderMin: 2, borderMax: 62,
        innerRing: true, star: true, starSize: 88, starMin: 16, starMax: 180,
        layout: 'horizontal', yin: false, roughness: 28, rotation: 0, opacity: 100
      },
      features: { star: true, innerRing: false, layout: false, yin: true, arc: true }
    },
    bilingual: {
      name: '中英文章',
      tag: '双语',
      vb: { w: 1000, h: 1000 },
      fields: [
        { key: 'topArc', label: '顶部环形外文', ph: '如：XINGCHEN TECHNOLOGY CO., LTD.', hint: '沿顶部圆弧排列，适合英文名称或拼音', max: 48 },
        { key: 'centerText', label: '中心文字（可选）', ph: '如：合同专用章', hint: '位于五角星下方，回车可换行；留空则仅保留五角星', max: 20, multiline: true },
        { key: 'bottomArc', label: '底部环形文字', ph: '如：CONTRACT SPECIAL SEAL', hint: '沿底部圆弧排列，可留空', max: 36 }
      ],
      sizes: [
        { key: 'top', label: '顶部环形外文', min: 10, max: 130 },
        { key: 'center', label: '中心文字', min: 8, max: 120 },
        { key: 'bottom', label: '底部环字', min: 8, max: 96 }
      ],
      defaults: {
        font: 'yahei', weight: 'bold',
        sizes: { top: 44, center: 44, bottom: 32 },
        letterSpacing: 5, borderWidth: 22, borderMin: 2, borderMax: 62,
        innerRing: true, star: true, starSize: 82, starMin: 16, starMax: 170,
        layout: 'horizontal', yin: false, roughness: 28, rotation: 0, opacity: 100
      },
      features: { star: true, innerRing: false, layout: false, yin: true, arc: true }
    },
    oval: {
      name: '椭圆章',
      tag: '椭圆',
      vb: { w: 1000, h: 700 },
      fields: [
        { key: 'topArc', label: '顶部环形文字', ph: '单位 / 机构名称', hint: '沿椭圆顶部弧线排列，自动适配弧度', max: 42 },
        { key: 'centerText', label: '中心文字（可选）', ph: '如：发票专用章', hint: '位于椭圆中部，回车可换行；留空则不显示', max: 20, multiline: true },
        { key: 'bottomArc', label: '底部环形文字（可选）', ph: '如：ARCHIVE SEAL', hint: '沿椭圆底部弧线排列，可留空', max: 32 },
        { key: 'bottomText', label: '底部横排小字（可选）', ph: '如：纳税人识别号：91110108MA01XC2027', hint: '位于椭圆下部，过长会自动缩小；可留空', max: 48 }
      ],
      sizes: [
        { key: 'top', label: '顶部环形字', min: 10, max: 120 },
        { key: 'center', label: '中心文字', min: 10, max: 140 },
        { key: 'bottom', label: '底部环形字', min: 8, max: 90 },
        { key: 'bottomText', label: '底部横排小字', min: 6, max: 64 }
      ],
      defaults: {
        font: 'hei', weight: 'bold',
        sizes: { top: 58, center: 68, bottom: 34, bottomText: 25 },
        letterSpacing: 4, borderWidth: 22, borderMin: 2, borderMax: 56,
        innerRing: false, star: false, starSize: 56, starMin: 12, starMax: 110,
        layout: 'horizontal', yin: false, roughness: 28, rotation: 0, opacity: 100
      },
      features: { star: true, innerRing: true, innerRingLabel: '内圈细线', layout: false, yin: true, arc: true }
    },
    square: {
      name: '方形公章',
      tag: '方章',
      vb: { w: 1000, h: 1000 },
      fields: [
        { key: 'mainText', label: '印章主文字', ph: '输入印章文字，如：星辰科技有限公司', hint: '自动换行并均分各行；按回车可手动分行', max: 28, multiline: true },
        { key: 'topSmall', label: '上方小字（可选）', ph: '如：CONTRACT SEAL', hint: '位于主文字上方，可留空', max: 28 },
        { key: 'bottomSmall', label: '下方小字（可选）', ph: '如：合同编号：XC-2027-001', hint: '位于主文字下方，可留空', max: 28 }
      ],
      sizes: [
        { key: 'main', label: '主文字字号', min: 20, max: 320 },
        { key: 'small', label: '上下小字', min: 6, max: 64 }
      ],
      defaults: {
        font: 'hei', weight: 'bold',
        sizes: { main: 150, small: 28 },
        letterSpacing: 6, borderWidth: 30, borderMin: 2, borderMax: 76,
        innerRing: false, star: false, starSize: 0, starMin: 0, starMax: 0,
        layout: 'horizontal', yin: false, roughness: 28, rotation: 0, opacity: 100
      },
      features: { star: false, innerRing: true, innerRingLabel: '内圈边线', layout: true, yin: true }
    },
    name: {
      name: '个人名章',
      tag: '名章',
      vb: { w: 1000, h: 1000 },
      fields: [
        { key: 'mainText', label: '名章文字', ph: '2–4 个字，如：张明远印', hint: '传统右起竖读：右上 → 右下 → 左上 → 左下；2 字竖排居中', max: 4 }
      ],
      sizes: [
        { key: 'main', label: '单字大小', min: 40, max: 340 }
      ],
      defaults: {
        font: 'song', weight: 'bold',
        sizes: { main: 190, small: 28 },
        letterSpacing: 0, borderWidth: 28, borderMin: 2, borderMax: 76,
        innerRing: false, star: false, starSize: 0, starMin: 0, starMax: 0,
        layout: 'grid', yin: true, roughness: 28, rotation: 0, opacity: 100
      },
      features: { star: false, innerRing: true, innerRingLabel: '内圈边线', layout: false, yin: true }
    },
    rect: {
      name: '长方形章',
      tag: '长章',
      vb: { w: 1000, h: 500 },
      fields: [
        { key: 'mainText', label: '印章主文字', ph: '如：检验合格', hint: '自动换行并适配内框；按回车可手动分行', max: 30, multiline: true },
        { key: 'topSmall', label: '上方小字（可选）', ph: '如：QUALITY CONTROL', hint: '位于主文字上方，可留空', max: 28 },
        { key: 'bottomSmall', label: '下方小字（可选）', ph: '如：QC PASS · 2027', hint: '位于主文字下方，可留空', max: 28 }
      ],
      sizes: [
        { key: 'main', label: '主文字字号', min: 20, max: 320 },
        { key: 'small', label: '上下小字', min: 6, max: 64 }
      ],
      defaults: {
        font: 'hei', weight: 'bold',
        sizes: { main: 128, small: 28 },
        letterSpacing: 4, borderWidth: 24, borderMin: 2, borderMax: 66,
        innerRing: false, star: false, starSize: 0, starMin: 0, starMax: 0,
        layout: 'horizontal', yin: false, roughness: 28, rotation: 0, opacity: 100
      },
      features: { star: false, innerRing: true, innerRingLabel: '内圈边线', layout: false, yin: true }
    },
    flower: {
      name: '花边章',
      tag: '花边',
      vb: { w: 1000, h: 1000 },
      fields: [
        { key: 'topArc', label: '顶部环形文字', ph: '单位 / 机构名称', hint: '沿顶部圆弧排列，自动适配长度', max: 44 },
        { key: 'centerText', label: '中心文字（可选）', ph: '如：荣誉证书', hint: '位于花边中央，回车可换行；留空则不显示', max: 20, multiline: true },
        { key: 'bottomArc', label: '底部环形文字', ph: '如：专用章', hint: '沿底部圆弧排列，可留空', max: 32 }
      ],
      sizes: [
        { key: 'top', label: '环形主文字', min: 12, max: 120 },
        { key: 'center', label: '中心文字', min: 16, max: 160 },
        { key: 'bottom', label: '底部环字', min: 10, max: 100 }
      ],
      defaults: {
        font: 'song', weight: 'bold',
        sizes: { top: 58, center: 98, bottom: 46 },
        letterSpacing: 5, borderWidth: 14, borderMin: 2, borderMax: 46,
        innerRing: true, star: false, starSize: 0, starMin: 0, starMax: 0,
        layout: 'horizontal', yin: false, roughness: 30, rotation: 0, opacity: 100
      },
      features: { star: false, innerRing: true, innerRingLabel: '内圈细线', layout: false, yin: false, arc: true }
    }
  };

  const STYLE_ORDER = ['round', 'double', 'oval', 'square', 'name', 'rect', 'bilingual', 'flower'];

  const PRESETS = [
    {
      id: 'gongzhang', name: '企业公章', style: 'round', colorMode: 'red', color: '#D02B1E',
      texts: { topArc: '星辰科技有限公司', centerText: '', bottomArc: '公章' },
      sizes: { top: 76, center: 48, bottom: 60 },
      letterSpacing: 9, borderWidth: 28, innerRing: false, star: true, starSize: 106, roughness: 34
    },
    {
      id: 'hetong', name: '合同专用章', style: 'round', colorMode: 'red',
      texts: { topArc: '星辰科技有限公司', centerText: '', bottomArc: '合同专用章' },
      sizes: { top: 74, center: 48, bottom: 56 },
      letterSpacing: 8, roughness: 32
    },
    {
      id: 'caiwu', name: '财务专用章', style: 'round', colorMode: 'red',
      texts: { topArc: '星辰科技有限公司', centerText: '', bottomArc: '财务专用章' },
      sizes: { top: 74, center: 48, bottom: 56 },
      letterSpacing: 8, roughness: 32
    },
    {
      id: 'renshi', name: '人事专用章', style: 'round', colorMode: 'red',
      texts: { topArc: '星辰科技有限公司', centerText: '', bottomArc: '人事专用章' },
      sizes: { top: 74, center: 48, bottom: 56 },
      letterSpacing: 8, roughness: 32
    },
    {
      id: 'fangzhang', name: '方形公章', style: 'square', colorMode: 'red',
      texts: { mainText: '星辰科技有限公司', topSmall: '', bottomSmall: '' },
      sizes: { main: 150, small: 28 },
      font: 'hei', weight: 'bold', letterSpacing: 6, borderWidth: 30, innerRing: false, layout: 'horizontal', yin: false, roughness: 30
    },
    {
      id: 'fanghetong', name: '方形合同章', style: 'square', colorMode: 'red',
      texts: { mainText: '合同专用章', topSmall: '', bottomSmall: '' },
      sizes: { main: 164, small: 28 },
      font: 'song', weight: 'bold', letterSpacing: 6, borderWidth: 28, innerRing: false, layout: 'vertical', yin: false, roughness: 30
    },
    {
      id: 'shuangquan', name: '双圈财务章', style: 'double', colorMode: 'red',
      texts: { topArc: '星辰科技有限公司', centerText: '财务专用章', bottomArc: 'FINANCIAL SEAL' },
      sizes: { top: 68, center: 48, bottom: 34 },
      font: 'hei', weight: 'bold', letterSpacing: 6, roughness: 30, starSize: 86
    },
    {
      id: 'shuangyu', name: '中英双语章', style: 'bilingual', colorMode: 'blue', color: '#1E4F9C',
      texts: { topArc: 'XINGCHEN TECHNOLOGY CO., LTD.', centerText: '合同专用章', bottomArc: 'CONTRACT SPECIAL SEAL' },
      sizes: { top: 44, center: 44, bottom: 32 },
      font: 'yahei', weight: 'bold', letterSpacing: 5, roughness: 28, starSize: 80
    },
    {
      id: 'english', name: '英文公司章', style: 'bilingual', colorMode: 'blue', color: '#173F9E',
      texts: { topArc: 'ORION GLOBAL TRADING CO., LTD.', centerText: '', bottomArc: 'OFFICIAL SEAL' },
      sizes: { top: 46, center: 40, bottom: 36 },
      font: 'georgia', weight: 'bold', letterSpacing: 4, roughness: 26, starSize: 104
    },
    {
      id: 'fapiao', name: '发票专用章', style: 'oval', colorMode: 'red',
      texts: { topArc: '星辰科技有限公司', centerText: '发票专用章', bottomArc: '', bottomText: '纳税人识别号：91110108MA01XC2027' },
      sizes: { top: 58, center: 74, bottom: 34, bottomText: 25 },
      font: 'song', weight: 'bold', letterSpacing: 4, borderWidth: 22, innerRing: false, star: false, roughness: 30
    },
    {
      id: 'hetong_oval', name: '椭圆合同章', style: 'oval', colorMode: 'red',
      texts: { topArc: '星辰科技有限公司', centerText: '合同专用章', bottomArc: '', bottomText: '合同编号：XC-2027-001' },
      sizes: { top: 54, center: 56, bottom: 34, bottomText: 26 },
      font: 'hei', weight: 'bold', letterSpacing: 4, borderWidth: 22, innerRing: true, star: true, starSize: 56, roughness: 30
    },
    {
      id: 'dangan', name: '档案专用章', style: 'oval', colorMode: 'blue', color: '#1E4F9C',
      texts: { topArc: '星辰科技有限公司', centerText: '档案专用章', bottomArc: '', bottomText: '档案编号：XC-2027-001' },
      sizes: { top: 52, center: 62, bottom: 34, bottomText: 26 },
      font: 'song', weight: 'bold', letterSpacing: 4, borderWidth: 22, innerRing: true, star: false, roughness: 34
    },
    {
      id: 'faren', name: '法人名章', style: 'name', colorMode: 'red',
      texts: { mainText: '张明远印' }, sizes: { main: 192 },
      font: 'song', weight: 'bold', letterSpacing: 0, borderWidth: 28, innerRing: false, yin: true, roughness: 26
    },
    {
      id: 'xianzhang', name: '闲章 · 晴窗读书', style: 'name', colorMode: 'blue', color: '#1E4F9C',
      texts: { mainText: '晴窗读书' }, sizes: { main: 184 },
      font: 'lishu', weight: 'bold', letterSpacing: 0, borderWidth: 26, innerRing: true, yin: false, roughness: 36
    },
    {
      id: 'jianyan', name: '检验合格章', style: 'rect', colorMode: 'blue', color: '#1E4F9C',
      texts: { mainText: '检验合格', topSmall: 'QUALITY CONTROL', bottomSmall: 'QC PASS · 2027' },
      sizes: { main: 172, small: 28 },
      font: 'hei', weight: 'bold', letterSpacing: 8, borderWidth: 24, innerRing: true, roughness: 28
    },
    {
      id: 'shoukuan', name: '收款专用章', style: 'rect', colorMode: 'red',
      texts: { mainText: '收款专用章', topSmall: '星辰科技有限公司', bottomSmall: '凭票结算 · 收款有效' },
      sizes: { main: 134, small: 28 },
      font: 'hei', weight: 'bold', letterSpacing: 5, borderWidth: 24, innerRing: false, roughness: 30
    },
    {
      id: 'riqi', name: '日期章', style: 'rect', colorMode: 'blue', color: '#1E4F9C',
      texts: { mainText: '2027年01月01日', topSmall: 'DATE STAMP', bottomSmall: '日期专用章' },
      sizes: { main: 92, small: 27 },
      font: 'song', weight: 'bold', letterSpacing: 3, borderWidth: 22, innerRing: false, roughness: 26
    },
    {
      id: 'huayuan', name: '荣誉证书花边章', style: 'flower', colorMode: 'red',
      texts: { topArc: '星辰科技有限公司', centerText: '荣誉证书', bottomArc: '专用章' },
      sizes: { top: 58, center: 100, bottom: 46 },
      font: 'song', weight: 'bold', letterSpacing: 6, borderWidth: 14, innerRing: true, roughness: 28
    },
    {
      id: 'zhijian_flower', name: '质检花边章', style: 'flower', colorMode: 'blue', color: '#1E4F9C',
      texts: { topArc: 'QUALITY INSPECTION', centerText: '质检合格', bottomArc: 'QUALITY PASSED' },
      sizes: { top: 44, center: 90, bottom: 32 },
      font: 'yahei', weight: 'bold', letterSpacing: 4, borderWidth: 14, innerRing: true, roughness: 30
    }
  ];

  const STYLE_FIRST_PRESET = {};
  PRESETS.forEach((p) => { if (!STYLE_FIRST_PRESET[p.style]) STYLE_FIRST_PRESET[p.style] = p.id; });

  /* ========================================================================
     二、通用工具
     ======================================================================== */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function getPath(obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  }
  function setPath(obj, path, value) {
    const parts = path.split('.');
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
    cur[parts[parts.length - 1]] = value;
  }

  function normalizeHex(v) {
    const s = String(v || '').trim().toUpperCase();
    return /^#[0-9A-F]{6}$/.test(s) ? s : '#D02B1E';
  }
  function colorNameFor(mode, hex) {
    const target = normalizeHex(hex);
    const hit = (PALETTES[mode] || []).find((p) => p.hex.toUpperCase() === target);
    return hit ? hit.name : '自定义色';
  }
  function fontStack(key) {
    const f = FONT_MAP.get(key);
    return f ? f.stack : FONTS[0].stack;
  }
  function fontOf(state, size) {
    return `${state.weight === 'bold' ? '700' : '400'} ${size}px ${fontStack(state.font)}`;
  }
  function formatBytes(n) {
    if (n >= 1048576) return (n / 1048576).toFixed(2) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  /* ========================================================================
     三、Canvas 绘制基础
     ======================================================================== */

  /* ---------- 图层偏移 / 命中框 / 实际字号记录（供鼠标拖动与尺寸提示使用） ---------- */

  function layerOffset(st, key) {
    const o = st && st.offsets ? st.offsets[key] : null;
    if (!o) return null;
    const x = Number(o.x) || 0, y = Number(o.y) || 0;
    return (x || y) ? { x, y } : null;
  }

  // 若该图层被拖动过，压入一次平移；返回 true 表示需要调用方 restore
  function withLayerOffset(ctx, st, key) {
    const o = layerOffset(st, key);
    if (!o) return false;
    ctx.save();
    ctx.translate(o.x, o.y);
    return true;
  }

  function recordLayerBox(key, label, st, x0, y0, x1, y1) {
    if (!key) return;
    const o = layerOffset(st, key);
    const ox = o ? o.x : 0, oy = o ? o.y : 0;
    layerBoxes.push({ key, label: label || key, x0: x0 + ox, y0: y0 + oy, x1: x1 + ox, y1: y1 + oy });
  }

  function recordLayerSize(key, size) {
    if (key) renderMetrics[key] = Math.round(size);
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function ellipsePath(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, TAU);
  }

  function drawStar(ctx, cx, cy, outer, inner, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  /* ---------- 直排文字：测量、换行、自动适配 ---------- */

  function trackedWidth(ctx, text, spacing) {
    const chars = Array.from(text);
    let w = 0;
    for (let i = 0; i < chars.length; i++) w += ctx.measureText(chars[i]).width;
    return w + spacing * Math.max(0, chars.length - 1);
  }

  function drawTracked(ctx, text, x, y, spacing, align = 'center') {
    const chars = Array.from(text);
    if (!chars.length) return 0;
    const total = trackedWidth(ctx, text, spacing);
    let cursor = align === 'center' ? x - total / 2 : (align === 'right' ? x - total : x);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const ch of chars) {
      const w = ctx.measureText(ch).width;
      if (ch !== ' ') ctx.fillText(ch, cursor, y);
      cursor += w + spacing;
    }
    return total;
  }

  const NO_START = new Set('，。、；：！？）》】」』”’…·.,;:!?)]}%');
  const NO_END = new Set('（《【「『“‘([{');

  function tokenizeForWrap(text, maxWidth, spacing, ctx) {
    const raw = [];
    let buf = '';
    const flush = () => { if (buf) { raw.push(buf); buf = ''; } };
    for (const ch of Array.from(text)) {
      if (/[A-Za-z0-9_@#&+\-\/:%\.]/.test(ch)) buf += ch;
      else { flush(); raw.push(ch); }
    }
    flush();
    const out = [];
    for (const tok of raw) {
      if (Array.from(tok).length > 1 && trackedWidth(ctx, tok, spacing) > maxWidth) {
        for (const ch of Array.from(tok)) out.push(ch);
      } else {
        out.push(tok);
      }
    }
    return out;
  }

  function wrapLines(ctx, text, maxWidth, spacing) {
    const out = [];
    const paras = String(text ?? '').replace(/\r/g, '').split('\n');
    for (const para of paras) {
      if (para === '') { out.push(''); continue; }
      const hasSpace = /\s/.test(para);
      const hasCJK = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/.test(para);
      const tokens = (hasSpace || !hasCJK)
        ? tokenizeForWrap(para, maxWidth, spacing, ctx)
        : Array.from(para);
      const fits = (s) => trackedWidth(ctx, s, spacing) <= maxWidth + 0.01;
      const lines = [];
      let line = '';
      for (const tok of tokens) {
        if (tok === ' ' && line === '') continue;
        if (tok === '\t' || tok === '\r') continue;
        if (NO_START.has(tok) && line !== '') { line += tok; continue; }
        const prevChar = line ? line[line.length - 1] : '';
        if (line !== '' && tok !== ' ' && !NO_END.has(prevChar) && !fits(line + tok)) {
          lines.push(line.replace(/\s+$/, ''));
          line = tok;
        } else {
          line += tok;
        }
      }
      if (line !== '' || !lines.length) lines.push(line.replace(/\s+$/, ''));

      // 无空格的中文段落：多行时尽量均分字数，避免出现 4+1 之类的孤字行
      if (!hasSpace && hasCJK && lines.length > 1) {
        const chars = Array.from(para);
        const n = chars.length;
        const k = lines.length;
        if (n >= k) {
          const base = Math.floor(n / k);
          const rem = n % k;
          const cand = [];
          let idx = 0;
          let ok = true;
          for (let i = 0; i < k; i++) {
            const cnt = base + (i < rem ? 1 : 0);
            const seg = chars.slice(idx, idx + cnt).join('');
            idx += cnt;
            if (!seg || trackedWidth(ctx, seg, spacing) > maxWidth + 0.01) { ok = false; break; }
            cand.push(seg);
          }
          if (ok) { out.push(...cand); continue; }
        }
      }
      out.push(...lines);
    }
    return out.length ? out : [''];
  }

  function layoutBlock(ctx, text, opts) {
    const { maxWidth, maxHeight, desiredSize, minSize = 16, spacing = 0, state, lineHeight = 1.15 } = opts;
    const safeW = Math.max(40, maxWidth);
    const safeH = Math.max(24, maxHeight);
    let size = Math.max(minSize, Math.round(desiredSize));
    let best = null;
    for (let iter = 0; iter < 80; iter++) {
      const sp = spacing * (size / Math.max(1, desiredSize));
      ctx.font = fontOf(state, size);
      const lines = wrapLines(ctx, text, safeW, sp);
      let widest = 0;
      for (const l of lines) widest = Math.max(widest, trackedWidth(ctx, l, sp));
      const height = (lines.length - 1) * size * lineHeight + size;
      best = { size, spacing: sp, lines, width: widest, height, lineHeight };
      if ((widest <= safeW + 0.5 && height <= safeH + 0.5) || size <= minSize) break;
      const next = Math.max(minSize, Math.floor(size * 0.94));
      if (next === size) break;
      size = next;
    }
    return best;
  }

  function drawTextBlock(ctx, layout, cx, anchorY, mode, state, color, layerKey, label) {
    if (!layout) return;
    ctx.font = fontOf(state, layout.size);
    ctx.fillStyle = color;
    const top = mode === 'top' ? anchorY : anchorY - layout.height / 2;
    for (let i = 0; i < layout.lines.length; i++) {
      const y = top + layout.size / 2 + i * layout.size * layout.lineHeight;
      drawTracked(ctx, layout.lines[i], cx, y, layout.spacing, 'center');
    }
    if (layerKey) {
      recordLayerSize(layerKey, layout.size);
      recordLayerBox(layerKey, label, state,
        cx - layout.width / 2 - 8, top - 4,
        cx + layout.width / 2 + 8, top + layout.height + 4);
    }
  }

  function fitSingleLine(ctx, text, opts) {
    const { maxWidth, desiredSize, minSize = 12, spacing = 0, state } = opts;
    text = String(text ?? '').replace(/\s*\n\s*/g, ' ').trim();
    if (!text) return null;
    let size = Math.max(minSize, Math.round(desiredSize));
    for (let i = 0; i < 60; i++) {
      const sp = spacing * (size / Math.max(1, desiredSize));
      ctx.font = fontOf(state, size);
      const width = trackedWidth(ctx, text, sp);
      if (width <= maxWidth + 0.5 || size <= minSize) return { text, size, spacing: sp, width };
      const next = Math.max(minSize, Math.floor(size * 0.94));
      if (next === size) return { text, size, spacing: sp, width };
      size = next;
    }
    return null;
  }

  function drawFittedLine(ctx, text, cx, y, opts) {
    const fit = fitSingleLine(ctx, text, opts);
    if (!fit) return null;
    ctx.font = fontOf(opts.state, fit.size);
    ctx.fillStyle = opts.color;
    drawTracked(ctx, fit.text, cx, y, fit.spacing, 'center');
    if (opts.layerKey) {
      recordLayerSize(opts.layerKey, fit.size);
      recordLayerBox(opts.layerKey, opts.label, opts.state,
        cx - fit.width / 2 - 8, y - fit.size * 0.58 - 4,
        cx + fit.width / 2 + 8, y + fit.size * 0.58 + 4);
    }
    return fit;
  }

  /* ---------- 圆弧 / 椭圆弧文字 ---------- */

  // 弧字适配：先按目标字号排；超出弧长时在允许范围内横向压缩（长体），压缩到下限后再逐步缩小字号
  function fitArcText(ctx, text, maxLen, desiredSize, spacing, state, minSize = 14, minSqueeze = 1) {
    const chars = Array.from(text);
    let size = Math.max(minSize, Math.round(desiredSize));
    const gapCount = Math.max(0, chars.length - 1);
    const allowSqueeze = minSqueeze < 1;
    for (let k = 0; k < 70; k++) {
      const sp = spacing * (size / Math.max(1, desiredSize));
      ctx.font = fontOf(state, size);
      let sum = 0;
      for (const ch of chars) sum += ctx.measureText(ch).width;
      const gaps = sp * gapCount;
      const sx = sum > 0 ? (maxLen - gaps) / sum : 1;
      if (sx >= 1) return { size, spacing: sp, sx: 1, total: sum + gaps };
      if (allowSqueeze && sx >= minSqueeze) return { size, spacing: sp, sx, total: sum * sx + gaps };
      const next = Math.max(minSize, Math.floor(size * 0.94));
      if (size <= minSize || next === size) {
        const s = allowSqueeze ? clamp(sx, 0.2, 1) : 1;
        return { size, spacing: sp, sx: s, total: sum * s + gaps };
      }
      size = next;
    }
    return { size, spacing, sx: 1, total: maxLen };
  }

  function arcMinSqueeze(state, opts) {
    if (opts && opts.squeeze === false) return 1;
    if (state && state.squeeze === false) return 1;
    return (opts && opts.minSqueeze) || 0.68;
  }

  function drawCircleArcText(ctx, text, cx, cy, radius, opts) {
    text = String(text ?? '').replace(/\n/g, ' ').trim();
    if (!text) return;
    const isBottom = opts.position === 'bottom';
    const st = opts.state;
    const desired = Math.max(6, Math.round(opts.desiredSize));

    // 目标字号在基准轨道上排不下时：先把轨道向外扩（不越界），再适当放宽环绕跨度
    let r = radius;
    let spanDeg = opts.maxSpanDeg;
    if (opts.maxRadius && opts.maxRadius > radius) {
      ctx.font = fontOf(st, desired);
      const chars0 = Array.from(text);
      let L = 0;
      for (const ch of chars0) L += ctx.measureText(ch).width;
      L += opts.spacing * Math.max(0, chars0.length - 1);
      const radPerDeg = Math.PI / 180;
      if (L > radius * spanDeg * radPerDeg) {
        r = Math.max(radius, Math.min(opts.maxRadius, L / (spanDeg * radPerDeg)));
        if (r * spanDeg * radPerDeg < L && opts.maxSpanDegExt) {
          spanDeg = Math.max(spanDeg, Math.min(opts.maxSpanDegExt, (L / r) / radPerDeg));
        }
      }
    }

    const maxLen = r * spanDeg * Math.PI / 180;
    const fit = fitArcText(ctx, text, maxLen, opts.desiredSize, opts.spacing, st, opts.minSize || 14, arcMinSqueeze(st, opts));
    ctx.font = fontOf(st, fit.size);
    ctx.fillStyle = opts.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width * fit.sx);
    const total = widths.reduce((a, b) => a + b, 0) + fit.spacing * Math.max(0, chars.length - 1);
    let cursor = -total / 2;
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (let i = 0; i < chars.length; i++) {
      const w = widths[i];
      const mid = cursor + w / 2;
      cursor += w + fit.spacing;
      if (chars[i] === ' ') continue;
      let angle, rot;
      if (!isBottom) {
        angle = -Math.PI / 2 + mid / r;
        rot = angle + Math.PI / 2;
      } else {
        angle = Math.PI / 2 - mid / r;
        rot = angle - Math.PI / 2;
      }
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      if (fit.sx !== 1) ctx.scale(fit.sx, 1);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      const half = fit.size * 0.56;
      if (x - half < bx0) bx0 = x - half;
      if (x + half > bx1) bx1 = x + half;
      if (y - half < by0) by0 = y - half;
      if (y + half > by1) by1 = y + half;
    }
    if (opts.layerKey && bx0 < bx1) {
      recordLayerSize(opts.layerKey, fit.size);
      recordLayerBox(opts.layerKey, opts.label, st, bx0 - 4, by0 - 4, bx1 + 4, by1 + 4);
    }
  }

  function buildEllipseArc(cx, cy, rx, ry, isBottom) {
    const N = 320;
    const xs = [], ys = [], ts = [], ss = [];
    let prevX = 0, prevY = 0, s = 0;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const t = isBottom ? (Math.PI - Math.PI * u) : (-Math.PI + Math.PI * u);
      const x = cx + rx * Math.cos(t);
      const y = cy + ry * Math.sin(t);
      if (i > 0) s += Math.hypot(x - prevX, y - prevY);
      xs.push(x); ys.push(y); ts.push(t); ss.push(s);
      prevX = x; prevY = y;
    }
    return { xs, ys, ts, ss, total: s, N };
  }

  function sampleEllipseArc(arc, s) {
    const { ss, ts, xs, ys, N } = arc;
    s = clamp(s, 0, arc.total);
    let lo = 0, hi = N;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (ss[mid] <= s) lo = mid; else hi = mid;
    }
    const seg = (ss[hi] - ss[lo]) || 1;
    const f = (s - ss[lo]) / seg;
    return {
      x: xs[lo] + (xs[hi] - xs[lo]) * f,
      y: ys[lo] + (ys[hi] - ys[lo]) * f,
      t: ts[lo] + (ts[hi] - ts[lo]) * f
    };
  }

  function drawEllipseArcText(ctx, text, cx, cy, rx, ry, opts) {
    text = String(text ?? '').replace(/\n/g, ' ').trim();
    if (!text) return;
    const isBottom = opts.position === 'bottom';
    const st = opts.state;
    const desired = Math.max(6, Math.round(opts.desiredSize));
    const fracBase = opts.maxFraction ?? (isBottom ? 0.64 : 0.8);
    const fracMax = opts.maxFractionExt ?? fracBase;

    // 目标字号排不下时，先把轨道向边框方向外扩，仍不够再放宽环绕占比
    let tx = rx, ty = ry, frac = fracBase;
    let arc = buildEllipseArc(cx, cy, tx, ty, isBottom);
    if (opts.maxRx && opts.maxRy) {
      ctx.font = fontOf(st, desired);
      const chars0 = Array.from(text);
      let L = 0;
      for (const ch of chars0) L += ctx.measureText(ch).width;
      L += opts.spacing * Math.max(0, chars0.length - 1);
      if (L > arc.total * frac) {
        const limX = Math.max(40, opts.maxRx - desired * 0.5);
        const limY = Math.max(30, opts.maxRy - desired * 0.5);
        const sMax = Math.max(0.5, Math.min(limX / rx, limY / ry));
        let s, f = frac;
        if (L <= arc.total * frac * sMax) {
          s = Math.max(1, L / (arc.total * frac));
        } else {
          s = sMax;
          f = Math.max(fracBase, Math.min(fracMax, L / (arc.total * s)));
        }
        if (s > 1.0001 || f > fracBase) {
          tx = rx * s; ty = ry * s; frac = f;
          arc = buildEllipseArc(cx, cy, tx, ty, isBottom);
        }
      }
    }

    const fit = fitArcText(ctx, text, arc.total * frac, desired, opts.spacing, st, opts.minSize || 12, arcMinSqueeze(st, opts));
    ctx.font = fontOf(st, fit.size);
    ctx.fillStyle = opts.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width * fit.sx);
    const total = widths.reduce((a, b) => a + b, 0) + fit.spacing * Math.max(0, chars.length - 1);
    let cursor = (arc.total - total) / 2;
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (let i = 0; i < chars.length; i++) {
      const w = widths[i];
      const midS = cursor + w / 2;
      cursor += w + fit.spacing;
      if (chars[i] === ' ') continue;
      const p = sampleEllipseArc(arc, midS);
      const rot = isBottom
        ? Math.atan2(-ty * Math.cos(p.t), tx * Math.sin(p.t))
        : Math.atan2(ty * Math.cos(p.t), -tx * Math.sin(p.t));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(rot);
      if (fit.sx !== 1) ctx.scale(fit.sx, 1);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
      const half = fit.size * 0.56;
      if (p.x - half < bx0) bx0 = p.x - half;
      if (p.x + half > bx1) bx1 = p.x + half;
      if (p.y - half < by0) by0 = p.y - half;
      if (p.y + half > by1) by1 = p.y + half;
    }
    if (opts.layerKey && bx0 < bx1) {
      recordLayerSize(opts.layerKey, fit.size);
      recordLayerBox(opts.layerKey, opts.label, st, bx0 - 4, by0 - 4, bx1 + 4, by1 + 4);
    }
  }

  /* ========================================================================
     四、各形制印章的绘制
     ======================================================================== */

  function drawRoundStamp(ctx, state, ink) {
    const cx = 500, cy = 500, R = 452, bw = state.borderWidth;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();

    if (state.innerRing) {
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R - bw / 2 - 26, 0, TAU);
      ctx.stroke();
    }

    // 文字环半径随边框粗细与字号自适应，保证大字号 / 粗边框时文字不会压到边框或内圈线
    const ringR = state.innerRing ? R - bw / 2 - 26 : R - bw / 2;
    const limitR = ringR - 10;
    const topMaxR = Math.max(190, limitR - state.sizes.top * 0.5);
    const topR = Math.min(344, topMaxR);
    const bottomR = Math.max(190, Math.min(342, limitR - state.sizes.bottom * 0.5));

    const offTop = withLayerOffset(ctx, state, 'topArc');
    drawCircleArcText(ctx, state.texts.topArc, cx, cy, topR, {
      position: 'top', maxSpanDeg: 208, maxSpanDegExt: 218, maxRadius: topMaxR,
      desiredSize: state.sizes.top, spacing: state.letterSpacing, state, color: ink,
      layerKey: 'topArc', label: '顶部环形文字'
    });
    if (offTop) ctx.restore();
    const offBot = withLayerOffset(ctx, state, 'bottomArc');
    drawCircleArcText(ctx, state.texts.bottomArc, cx, cy, bottomR, {
      position: 'bottom', maxSpanDeg: 122, desiredSize: state.sizes.bottom,
      spacing: state.letterSpacing, state, color: ink,
      layerKey: 'bottomArc', label: '底部环形文字'
    });
    if (offBot) ctx.restore();

    if (state.star) drawStar(ctx, cx, cy, state.starSize, state.starSize * 0.382, ink);

    const centerText = String(state.texts.centerText ?? '').trim();
    if (centerText) {
      const offCenter = withLayerOffset(ctx, state, 'centerText');
      // 中心文字的可排区域随上下弧字与五角星的实际占位动态收缩，避免极端字号下互相叠压
      const safeBottom = cy + bottomR - Math.min(state.sizes.bottom, 200) * 0.56 - 10;
      const safeTop = cy - topR + Math.min(state.sizes.top, 200) * 0.56 + 8;
      if (state.star) {
        const topY = cy + state.starSize + 16;
        const bottomLimit = Math.min(786, safeBottom);
        const layout = layoutBlock(ctx, state.texts.centerText, {
          maxWidth: 520, maxHeight: Math.max(30, bottomLimit - topY),
          desiredSize: state.sizes.center, minSize: 14,
          spacing: state.letterSpacing, state
        });
        drawTextBlock(ctx, layout, cx, topY, 'top', state, ink, 'centerText', '中心文字');
      } else {
        const maxHeight = Math.max(60, Math.min(460, 2 * (safeBottom - cy), 2 * (cy - safeTop)));
        const layout = layoutBlock(ctx, state.texts.centerText, {
          maxWidth: 560, maxHeight, desiredSize: state.sizes.center,
          minSize: 14, spacing: state.letterSpacing, state
        });
        drawTextBlock(ctx, layout, cx, cy + 4, 'center', state, ink, 'centerText', '中心文字');
      }
      if (offCenter) ctx.restore();
    }
  }

  function drawDoubleStamp(ctx, state, ink) {
    const cx = 500, cy = 500, R = 452, bw = state.borderWidth;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = bw;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();

    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 413, 0, TAU);
    ctx.stroke();

    const limitR = 413 - 12 - bw / 2;
    const topMaxR = Math.max(170, limitR - state.sizes.top * 0.5);
    const topR = Math.min(334, topMaxR);
    const bottomR = Math.max(170, Math.min(328, limitR - state.sizes.bottom * 0.5));

    const offTop = withLayerOffset(ctx, state, 'topArc');
    drawCircleArcText(ctx, state.texts.topArc, cx, cy, topR, {
      position: 'top', maxSpanDeg: 208, maxSpanDegExt: 224, maxRadius: topMaxR,
      desiredSize: state.sizes.top, spacing: state.letterSpacing, state, color: ink,
      layerKey: 'topArc', label: '顶部环形文字'
    });
    if (offTop) ctx.restore();
    const offBot = withLayerOffset(ctx, state, 'bottomArc');
    drawCircleArcText(ctx, state.texts.bottomArc, cx, cy, bottomR, {
      position: 'bottom', maxSpanDeg: 116, desiredSize: state.sizes.bottom,
      spacing: state.letterSpacing, state, color: ink,
      layerKey: 'bottomArc', label: '底部环形文字'
    });
    if (offBot) ctx.restore();

    if (state.star) drawStar(ctx, cx, cy, state.starSize, state.starSize * 0.382, ink);

    const centerText = String(state.texts.centerText ?? '').trim();
    if (centerText) {
      const offCenter = withLayerOffset(ctx, state, 'centerText');
      const safeBottom = cy + bottomR - Math.min(state.sizes.bottom, 200) * 0.56 - 10;
      const safeTop = cy - topR + Math.min(state.sizes.top, 200) * 0.56 + 8;
      if (state.star) {
        const topY = cy + state.starSize + 14;
        const bottomLimit = Math.min(788, safeBottom);
        const layout = layoutBlock(ctx, state.texts.centerText, {
          maxWidth: 536, maxHeight: Math.max(30, bottomLimit - topY),
          desiredSize: state.sizes.center, minSize: 14,
          spacing: state.letterSpacing, state
        });
        drawTextBlock(ctx, layout, cx, topY, 'top', state, ink, 'centerText', '中心文字');
      } else {
        const maxHeight = Math.max(60, Math.min(470, 2 * (safeBottom - cy), 2 * (cy - safeTop)));
        const layout = layoutBlock(ctx, state.texts.centerText, {
          maxWidth: 580, maxHeight, desiredSize: state.sizes.center,
          minSize: 14, spacing: state.letterSpacing, state
        });
        drawTextBlock(ctx, layout, cx, cy, 'center', state, ink, 'centerText', '中心文字');
      }
      if (offCenter) ctx.restore();
    }
  }

  function measureBottomArcTop(ctx, text, cx, cy, rx, ry, fraction, desiredSize, spacing, state) {
    text = String(text ?? '').replace(/\n/g, ' ').trim();
    if (!text) return null;
    const arc = buildEllipseArc(cx, cy, rx, ry, true);
    const fit = fitArcText(ctx, text, arc.total * fraction, desiredSize, spacing, state, 12, arcMinSqueeze(state));
    ctx.font = fontOf(state, fit.size);
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width * fit.sx);
    const total = widths.reduce((a, b) => a + b, 0) + fit.spacing * Math.max(0, chars.length - 1);
    let cursor = (arc.total - total) / 2;
    let minTop = Infinity;
    for (let i = 0; i < chars.length; i++) {
      const w = widths[i];
      const midS = cursor + w / 2;
      cursor += w + fit.spacing;
      if (chars[i] === ' ') continue;
      const p = sampleEllipseArc(arc, midS);
      const rot = Math.atan2(-ry * Math.cos(p.t), rx * Math.sin(p.t));
      const halfH = fit.size * 0.56;
      const extent = Math.abs(Math.sin(rot)) * (w / 2) + Math.abs(Math.cos(rot)) * halfH;
      minTop = Math.min(minTop, p.y - extent);
    }
    return Number.isFinite(minTop) ? minTop : null;
  }

  function drawOvalStamp(ctx, state, ink) {
    const cx = 500, cy = 350, rx = 452, ry = 298, bw = state.borderWidth;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = bw;
    ellipsePath(ctx, cx, cy, rx, ry);
    ctx.stroke();

    let innerRx = rx - bw / 2, innerRy = ry - bw / 2;
    let textRx, textRy;
    let boundRy = ry - bw / 2;
    if (state.innerRing) {
      const r2x = rx - bw / 2 - 30, r2y = ry - bw / 2 - 30;
      ctx.lineWidth = 3.4;
      ellipsePath(ctx, cx, cy, r2x, r2y);
      ctx.stroke();
      innerRx = r2x - 1.7;
      innerRy = r2y - 1.7;
      boundRy = r2y;
      textRx = r2x - 60;
      textRy = r2y - 58;
    } else {
      textRx = rx - 78;
      textRy = ry - 74;
    }
    // 大字号时把环形文字轨道向内收，避免顶到边框或内圈线
    const arcSizeMax = Math.max(state.sizes.top || 0, state.sizes.bottom || 0);
    textRy = Math.min(textRy, Math.max(110, boundRy - 8 - arcSizeMax * 0.5));

    const topArcText = String(state.texts.topArc ?? '');
    const bottomArcText = String(state.texts.bottomArc ?? '');
    const bottomText = String(state.texts.bottomText ?? '').replace(/\s*\n\s*/g, ' ').trim();
    const hasBottomArc = !!bottomArcText.trim();
    const hasBottomText = !!bottomText;

    // 当底部环字与底部横排小字同时存在时：收窄环字弧度并实测其上沿，把横排小字排在环字上方，避免相互叠压
    const arcFraction = hasBottomText ? 0.44 : 0.66;
    const btDesired = state.sizes.bottomText;
    const btHalf = btDesired * 0.56;
    let bottomArcTop = null;
    if (hasBottomArc) {
      bottomArcTop = measureBottomArcTop(ctx, bottomArcText, cx, cy, textRx, textRy, arcFraction, state.sizes.bottom, state.letterSpacing, state);
    }
    let bottomTextY = cy + 166;
    if (hasBottomText && hasBottomArc && bottomArcTop != null) {
      bottomTextY = Math.max(cy + 106, Math.min(cy + 166, bottomArcTop - 16 - btHalf));
    }

    const offTop = withLayerOffset(ctx, state, 'topArc');
    drawEllipseArcText(ctx, topArcText, cx, cy, textRx, textRy, {
      position: 'top', maxFraction: 0.8, maxFractionExt: 0.95,
      maxRx: innerRx - 6, maxRy: innerRy - 6,
      desiredSize: state.sizes.top, spacing: state.letterSpacing, state, color: ink,
      layerKey: 'topArc', label: '顶部环形文字'
    });
    if (offTop) ctx.restore();
    const offBot = withLayerOffset(ctx, state, 'bottomArc');
    drawEllipseArcText(ctx, bottomArcText, cx, cy, textRx, textRy, {
      position: 'bottom', maxFraction: arcFraction, desiredSize: state.sizes.bottom,
      spacing: state.letterSpacing, state, color: ink,
      layerKey: 'bottomArc', label: '底部环形文字'
    });
    if (offBot) ctx.restore();

    const starY = cy - 78;
    if (state.star) drawStar(ctx, cx, starY, state.starSize, state.starSize * 0.382, ink);

    if (hasBottomText) {
      const ratio = Math.min(0.96, Math.abs(bottomTextY - cy) / innerRy);
      const chord = 2 * innerRx * Math.sqrt(Math.max(0, 1 - ratio * ratio));
      const offBt = withLayerOffset(ctx, state, 'bottomText');
      drawFittedLine(ctx, bottomText, cx, bottomTextY, {
        maxWidth: Math.max(120, chord - 52), desiredSize: btDesired,
        minSize: 12, spacing: state.letterSpacing * 0.35, state, color: ink,
        layerKey: 'bottomText', label: '底部横排小字'
      });
      if (offBt) ctx.restore();
    }

    const centerBottomLimit = hasBottomText
      ? bottomTextY - btHalf - 12
      : (hasBottomArc && bottomArcTop != null ? bottomArcTop - 14 : cy + innerRy * 0.62);
    const centerText = String(state.texts.centerText ?? '').trim();
    if (centerText) {
      const offCenter = withLayerOffset(ctx, state, 'centerText');
      if (state.star) {
        const topY = starY + state.starSize + 10;
        const layout = layoutBlock(ctx, state.texts.centerText, {
          maxWidth: Math.min(560, 2 * innerRx * 0.94 - 76),
          maxHeight: Math.max(24, centerBottomLimit - topY),
          desiredSize: state.sizes.center, minSize: 14,
          spacing: state.letterSpacing, state
        });
        drawTextBlock(ctx, layout, cx, topY, 'top', state, ink, 'centerText', '中心文字');
      } else {
        const centerY = cy + 4;
        const topLimit = cy - textRy + 46;
        const maxH = Math.max(48, Math.min(centerY - topLimit, centerBottomLimit - centerY) * 2);
        const layout = layoutBlock(ctx, state.texts.centerText, {
          maxWidth: 600, maxHeight: maxH, desiredSize: state.sizes.center,
          minSize: 14, spacing: state.letterSpacing, state
        });
        drawTextBlock(ctx, layout, cx, centerY, 'center', state, ink, 'centerText', '中心文字');
      }
      if (offCenter) ctx.restore();
    }
  }

  function drawNameGrid(ctx, state, ink) {
    const chars = Array.from(String(state.texts.mainText ?? '').replace(/\s+/g, '')).slice(0, 4);
    if (!chars.length) return;
    const n = chars.length;
    // 依据边框粗细 / 内圈线 / 字数计算单字可用的最大字号，保证任意字号下都不越出印框
    const half = Math.max(120, 430 - state.borderWidth / 2 - 26 - (state.innerRing ? 16 : 0) - 8);
    const reach = n <= 1 ? 0.5 : (n === 2 ? 1.30 : 1.37);
    const maxFit = Math.floor(half / reach);
    const size = clamp(state.sizes.main, 24, Math.max(40, maxFit));
    ctx.font = fontOf(state, size);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const off = size * 0.86;
    const pts = [];
    if (n === 1) {
      pts.push([500, 500]);
    } else if (n === 2) {
      pts.push([500, 500 - off * 0.92], [500, 500 + off * 0.92]);
    } else if (n === 3) {
      pts.push([500 + off * 0.92, 500 - off], [500 + off * 0.92, 500 + off], [500 - off * 0.92, 500]);
    } else {
      pts.push(
        [500 + off * 0.92, 500 - off], [500 + off * 0.92, 500 + off],
        [500 - off * 0.92, 500 - off], [500 - off * 0.92, 500 + off]
      );
    }
    for (let i = 0; i < n; i++) ctx.fillText(chars[i], pts[i][0], pts[i][1]);
    recordLayerSize('mainText', size);
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    for (const [px, py] of pts) {
      bx0 = Math.min(bx0, px - size * 0.5); bx1 = Math.max(bx1, px + size * 0.5);
      by0 = Math.min(by0, py - size * 0.5); by1 = Math.max(by1, py + size * 0.5);
    }
    recordLayerBox('mainText', '名章文字', state, bx0 - 6, by0 - 6, bx1 + 6, by1 + 6);
  }

  function drawSquareVertical(ctx, state, ink, text, cx, cy, areaW, areaH) {
    const clean = text.replace(/\r/g, '');
    let desired = state.sizes.main;
    for (let iter = 0; iter < 70; iter++) {
      const size = Math.max(20, Math.round(desired));
      const charGap = Math.max(2, state.letterSpacing * 0.4);
      const colGap = size * 0.2 + state.letterSpacing * 0.5;
      const cap = Math.max(1, Math.floor((areaH + charGap) / (size + charGap)));
      let cols;
      if (clean.includes('\n')) {
        cols = [];
        for (const para of clean.split('\n')) {
          const chars = Array.from(para.replace(/\s+/g, ''));
          if (!chars.length) continue;
          for (let i = 0; i < chars.length; i += cap) cols.push(chars.slice(i, i + cap));
        }
      } else {
        const chars = Array.from(clean.replace(/\s+/g, ''));
        if (!chars.length) return;
        const num = Math.max(1, Math.ceil(chars.length / cap));
        cols = [];
        let idx = 0;
        const base = Math.floor(chars.length / num);
        const rem = chars.length % num;
        for (let c = 0; c < num; c++) {
          const cnt = base + (c < rem ? 1 : 0);
          cols.push(chars.slice(idx, idx + cnt));
          idx += cnt;
        }
      }
      if (!cols.length) return;
      const maxChars = Math.max(...cols.map((c) => c.length));
      const totalW = cols.length * size + (cols.length - 1) * colGap;
      const totalH = maxChars * size + (maxChars - 1) * charGap;
      if ((totalW <= areaW + 0.5 && totalH <= areaH + 0.5) || size <= 20) {
        ctx.font = fontOf(state, size);
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        cols.forEach((col, ci) => {
          const x = cx + totalW / 2 - size / 2 - ci * (size + colGap);
          const colH = col.length * size + (col.length - 1) * charGap;
          const top = cy - colH / 2;
          col.forEach((ch, ri) => {
            ctx.fillText(ch, x, top + size / 2 + ri * (size + charGap));
          });
        });
        return;
      }
      desired = Math.max(20, Math.floor(size * 0.94));
    }
  }

  function drawSquareStamp(ctx, state, ink, isName) {
    const bw = state.borderWidth;
    const x0 = 70, y0 = 70, w0 = 860, h0 = 860;
    const radius = isName ? 22 : 28;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = bw;
    roundedRectPath(ctx, x0, y0, w0, h0, radius);
    ctx.stroke();

    let inset = x0 + bw / 2 + 26;
    if (state.innerRing) {
      const ii = bw / 2 + 20;
      ctx.lineWidth = 3.4;
      roundedRectPath(ctx, x0 + ii, y0 + ii, w0 - 2 * ii, h0 - 2 * ii, Math.max(8, radius - ii + 4));
      ctx.stroke();
      inset += 16;
    }

    if (isName) {
      const offName = withLayerOffset(ctx, state, 'mainText');
      drawNameGrid(ctx, state, ink);
      if (offName) ctx.restore();
      return;
    }

    const areaTop0 = inset, areaBottom0 = 1000 - inset;
    const areaLeft = inset, areaRight = 1000 - inset;
    const smallSize = state.sizes.small;
    const maxSmallW = (areaRight - areaLeft) - 30;
    let areaTop = areaTop0, areaBottom = areaBottom0;

    if (String(state.texts.topSmall ?? '').trim()) {
      const y = areaTop0 + smallSize * 0.56;
      const offTS = withLayerOffset(ctx, state, 'topSmall');
      drawFittedLine(ctx, state.texts.topSmall, 500, y, {
        maxWidth: maxSmallW, desiredSize: smallSize, minSize: 12,
        spacing: state.letterSpacing * 0.6, state, color: ink,
        layerKey: 'topSmall', label: '上方小字'
      });
      if (offTS) ctx.restore();
      areaTop = y + smallSize * 0.56 + 24;
    }
    if (String(state.texts.bottomSmall ?? '').trim()) {
      const y = areaBottom0 - smallSize * 0.56;
      const offBS = withLayerOffset(ctx, state, 'bottomSmall');
      drawFittedLine(ctx, state.texts.bottomSmall, 500, y, {
        maxWidth: maxSmallW, desiredSize: smallSize, minSize: 12,
        spacing: state.letterSpacing * 0.6, state, color: ink,
        layerKey: 'bottomSmall', label: '下方小字'
      });
      if (offBS) ctx.restore();
      areaBottom = y - smallSize * 0.56 - 24;
    }

    const text = String(state.texts.mainText ?? '');
    if (!text.trim()) return;
    const areaW = Math.max(80, areaRight - areaLeft);
    const areaH = Math.max(60, areaBottom - areaTop);
    const centerY = (areaTop + areaBottom) / 2;

    const offMain = withLayerOffset(ctx, state, 'mainText');
    if (state.layout === 'vertical') {
      drawSquareVertical(ctx, state, ink, text, 500, centerY, areaW, areaH);
      recordLayerSize('mainText', state.sizes.main);
      recordLayerBox('mainText', '印章主文字', state, 500 - areaW / 2, centerY - areaH / 2, 500 + areaW / 2, centerY + areaH / 2);
    } else {
      const layout = layoutBlock(ctx, text, {
        maxWidth: areaW, maxHeight: areaH, desiredSize: state.sizes.main,
        minSize: 20, spacing: state.letterSpacing, state
      });
      drawTextBlock(ctx, layout, 500, centerY, 'center', state, ink, 'mainText', '印章主文字');
    }
    if (offMain) ctx.restore();
  }

  function drawRectStamp(ctx, state, ink) {
    const bw = state.borderWidth;
    const x0 = 48, y0 = 48, w0 = 904, h0 = 404, r0 = 36;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = bw;
    roundedRectPath(ctx, x0, y0, w0, h0, r0);
    ctx.stroke();

    let insetX = x0 + bw / 2 + 24;
    let insetY = y0 + bw / 2 + 24;
    if (state.innerRing) {
      const ii = bw / 2 + 20;
      ctx.lineWidth = 3.4;
      roundedRectPath(ctx, x0 + ii, y0 + ii, w0 - 2 * ii, h0 - 2 * ii, Math.max(10, r0 - ii + 4));
      ctx.stroke();
      insetX += 14;
      insetY += 14;
    }

    const left = insetX, right = 1000 - insetX, top = insetY, bottom = 500 - insetY;
    const smallSize = state.sizes.small;
    const maxSmallW = (right - left) - 24;
    let mainTop = top, mainBottom = bottom;

    if (String(state.texts.topSmall ?? '').trim()) {
      const y = top + smallSize * 0.56;
      const offTS = withLayerOffset(ctx, state, 'topSmall');
      drawFittedLine(ctx, state.texts.topSmall, 500, y, {
        maxWidth: maxSmallW, desiredSize: smallSize, minSize: 12,
        spacing: state.letterSpacing * 0.6, state, color: ink,
        layerKey: 'topSmall', label: '上方小字'
      });
      if (offTS) ctx.restore();
      mainTop = y + smallSize * 0.56 + 16;
    }
    if (String(state.texts.bottomSmall ?? '').trim()) {
      const y = bottom - smallSize * 0.56;
      const offBS = withLayerOffset(ctx, state, 'bottomSmall');
      drawFittedLine(ctx, state.texts.bottomSmall, 500, y, {
        maxWidth: maxSmallW, desiredSize: smallSize, minSize: 12,
        spacing: state.letterSpacing * 0.6, state, color: ink,
        layerKey: 'bottomSmall', label: '下方小字'
      });
      if (offBS) ctx.restore();
      mainBottom = y - smallSize * 0.56 - 16;
    }

    const text = String(state.texts.mainText ?? '');
    if (!text.trim()) return;
    const areaW = Math.max(80, right - left);
    const areaH = Math.max(40, mainBottom - mainTop);
    const layout = layoutBlock(ctx, text, {
      maxWidth: areaW, maxHeight: areaH, desiredSize: state.sizes.main,
      minSize: 18, spacing: state.letterSpacing, state
    });
    const offMain = withLayerOffset(ctx, state, 'mainText');
    drawTextBlock(ctx, layout, 500, (mainTop + mainBottom) / 2, 'center', state, ink, 'mainText', '印章主文字');
    if (offMain) ctx.restore();
  }

  function drawFlowerStamp(ctx, state, ink) {
    const cx = 500, cy = 500;
    const base = 420, depth = 30, lobes = 20, samples = 1600;
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.lineWidth = state.borderWidth;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const a = (i / samples) * TAU;
      const r = base + depth * (0.5 - 0.5 * Math.cos(lobes * a));
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    if (state.innerRing) {
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 386, 0, TAU);
      ctx.stroke();
    }

    const limitR = (state.innerRing ? 386 : base - state.borderWidth / 2) - 10;
    const topMaxR = Math.max(190, limitR - state.sizes.top * 0.5);
    const topR = Math.min(318, topMaxR);
    const bottomR = Math.max(190, Math.min(316, limitR - state.sizes.bottom * 0.5));

    const offTop = withLayerOffset(ctx, state, 'topArc');
    drawCircleArcText(ctx, state.texts.topArc, cx, cy, topR, {
      position: 'top', maxSpanDeg: 206, maxSpanDegExt: 230, maxRadius: topMaxR,
      desiredSize: state.sizes.top, spacing: state.letterSpacing, state, color: ink,
      layerKey: 'topArc', label: '顶部环形文字'
    });
    if (offTop) ctx.restore();
    const offBot = withLayerOffset(ctx, state, 'bottomArc');
    drawCircleArcText(ctx, state.texts.bottomArc, cx, cy, bottomR, {
      position: 'bottom', maxSpanDeg: 114, desiredSize: state.sizes.bottom,
      spacing: state.letterSpacing, state, color: ink,
      layerKey: 'bottomArc', label: '底部环形文字'
    });
    if (offBot) ctx.restore();

    const centerText = String(state.texts.centerText ?? '').trim();
    if (centerText) {
      const offCenter = withLayerOffset(ctx, state, 'centerText');
      const layout = layoutBlock(ctx, state.texts.centerText, {
        maxWidth: 540, maxHeight: 430, desiredSize: state.sizes.center,
        minSize: 20, spacing: state.letterSpacing, state
      });
      drawTextBlock(ctx, layout, cx, cy, 'center', state, ink, 'centerText', '中心文字');
      if (offCenter) ctx.restore();
    }
  }

  function drawStampContent(ctx, state) {
    layerBoxes = [];
    renderMetrics = {};
    const ink = state.color || '#D02B1E';
    switch (state.style) {
      case 'round': drawRoundStamp(ctx, state, ink); break;
      case 'double':
      case 'bilingual': drawDoubleStamp(ctx, state, ink); break;
      case 'oval': drawOvalStamp(ctx, state, ink); break;
      case 'square': drawSquareStamp(ctx, state, ink, false); break;
      case 'name': drawSquareStamp(ctx, state, ink, true); break;
      case 'rect': drawRectStamp(ctx, state, ink); break;
      case 'flower': drawFlowerStamp(ctx, state, ink); break;
    }
  }

  // 阴刻（白文）底版：比外框再大一圈的实心形状；随后把阳刻内容从底版中“挖空”
  function drawYinBase(ctx, state) {
    const bw = state.borderWidth;
    ctx.fillStyle = state.color || '#D02B1E';
    switch (state.style) {
      case 'round':
      case 'double':
      case 'bilingual': {
        const r = Math.min(492, 452 + bw / 2 + 12);
        ctx.beginPath();
        ctx.arc(500, 500, r, 0, TAU);
        ctx.fill();
        break;
      }
      case 'oval': {
        const rx = 452 + bw / 2 + 10;
        const ry = 298 + bw / 2 + 10;
        ellipsePath(ctx, 500, 350, rx, ry);
        ctx.fill();
        break;
      }
      case 'square':
      case 'name': {
        const radius = state.style === 'name' ? 22 : 28;
        const ex = bw / 2 + 12;
        roundedRectPath(ctx, 70 - ex, 70 - ex, 860 + ex * 2, 860 + ex * 2, radius + ex);
        ctx.fill();
        break;
      }
      case 'rect': {
        const ex = bw / 2 + 10;
        roundedRectPath(ctx, 48 - ex, 48 - ex, 904 + ex * 2, 404 + ex * 2, 36 + ex);
        ctx.fill();
        break;
      }
      default: break;
    }
  }

  /* ---------- 印泥做旧纹理 ---------- */

  function applyInkTexture(ctx, outW, outH, view, state) {
    const r = clamp(state.roughness, 0, 100);
    if (r <= 0) return;

    const pxPerUnit = outW / view.w;
    const factor = (view.w * view.h) / 1e6;
    const seed = (state.seed ^ Math.imul(r + 17, 2654435761) ^ Math.imul(hashString(state.style) + 3, 40503)) >>> 0;
    const rand = mulberry32(seed);

    ctx.save();
    ctx.setTransform(pxPerUnit, 0, 0, pxPerUnit, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';

    // 先在大尺度上制造几处“着墨不匀”的柔和缺墨区，让纹理成片而不是均匀噪点
    const zones = [];
    const nZones = Math.max(4, Math.round(20 * Math.sqrt(factor)));
    for (let i = 0; i < nZones; i++) {
      const rx = 46 + rand() * 135;
      const z = {
        x: rand() * view.w, y: rand() * view.h, rx,
        ry: rx * (0.42 + rand() * 0.5),
        rot: -0.55 + rand() * 1.1,
        s: 0.35 + rand() * 0.8
      };
      zones.push(z);
      const rr = (z.rx + z.ry) * 0.85;
      const grd = ctx.createRadialGradient(z.x, z.y, 0, z.x, z.y, rr);
      grd.addColorStop(0, `rgba(0,0,0,${(0.025 + z.s * 0.055).toFixed(3)})`);
      grd.addColorStop(0.55, `rgba(0,0,0,${(0.012 + z.s * 0.026).toFixed(3)})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.ellipse(z.x, z.y, z.rx * 1.15, Math.max(z.ry, z.rx * 0.65), z.rot, 0, TAU);
      ctx.fill();
    }

    const samplePoint = () => {
      if (rand() < 0.56) {
        const z = zones[Math.floor(rand() * zones.length)];
        const gx = (rand() + rand() + rand() - 1.5) / 1.5;
        const gy = (rand() + rand() + rand() - 1.5) / 1.5;
        const cosR = Math.cos(z.rot), sinR = Math.sin(z.rot);
        return {
          x: clamp(z.x + (gx * z.rx * cosR - gy * z.ry * sinR), 0, view.w),
          y: clamp(z.y + (gx * z.rx * sinR + gy * z.ry * cosR), 0, view.h),
          weight: z.s
        };
      }
      return { x: rand() * view.w, y: rand() * view.h, weight: 0.9 };
    };

    // 细碎颗粒：模拟印泥未完全着纸的针孔
    const nGrain = Math.round(r * 150 * factor);
    for (let i = 0; i < nGrain; i++) {
      const p = samplePoint();
      const rad = 0.38 + Math.pow(rand(), 2.4) * 2.9;
      const a = clamp((0.10 + rand() * 0.46) * (0.62 + p.weight * 0.45), 0.05, 0.9);
      ctx.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, TAU);
      ctx.fill();
    }

    // 较大墨斑：几枚椭圆叠加，形成不规则缺墨
    const nBlot = Math.round(r * 9 * factor);
    for (let i = 0; i < nBlot; i++) {
      const p = samplePoint();
      const rad = 2.4 + Math.pow(rand(), 1.9) * 6.2;
      const a = 0.04 + rand() * 0.1;
      ctx.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`;
      for (let j = 0; j < 2; j++) {
        ctx.beginPath();
        ctx.ellipse(
          p.x + (rand() - 0.5) * rad * 1.5, p.y + (rand() - 0.5) * rad * 1.5,
          rad * (0.6 + rand() * 0.6), rad * (0.42 + rand() * 0.5),
          rand() * Math.PI, 0, TAU
        );
        ctx.fill();
      }
    }

    // 细微纸纤维刮痕：多数近水平，少量纵向
    const nFiber = Math.round(r * 6 * factor);
    ctx.lineCap = 'round';
    for (let i = 0; i < nFiber; i++) {
      const p = samplePoint();
      const len = 3 + rand() * 18;
      const ang = (rand() - 0.5) * 0.45 + (rand() < 0.28 ? Math.PI / 2 : 0);
      ctx.strokeStyle = `rgba(0,0,0,${(0.09 + rand() * 0.25).toFixed(3)})`;
      ctx.lineWidth = 0.5 + rand() * 1.1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(ang) * len, p.y + Math.sin(ang) * len);
      ctx.stroke();
    }

    ctx.restore();
  }

  /* ---------- 最终画布合成 ---------- */

  function getOutputView(state) {
    const { w, h } = STYLES[state.style].vb;
    const deg = clamp(state.rotation || 0, -180, 180);
    if (Math.abs(deg) < 0.01) return { w, h, rot: 0, baseW: w, baseH: h };
    const rad = deg * Math.PI / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    return { w: w * c + h * s, h: w * s + h * c, rot: rad, baseW: w, baseH: h };
  }

  function renderStamp(canvas, outW, state) {
    const meta = STYLES[state.style];
    const view = getOutputView(state);
    outW = Math.round(outW);
    const outH = Math.max(1, Math.round(outW * view.h / view.w));
    const scale = outW / view.w;

    const setup = (c) => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, outW, outH);
      c.save();
      c.translate(outW / 2, outH / 2);
      if (view.rot) c.rotate(view.rot);
      c.scale(scale, scale);
      c.translate(-view.baseW / 2, -view.baseH / 2);
    };

    const normal = document.createElement('canvas');
    normal.width = outW;
    normal.height = outH;
    const nctx = normal.getContext('2d');
    setup(nctx);
    drawStampContent(nctx, state);
    nctx.restore();

    let layer = normal;
    let lctx = nctx;

    if (state.yin && meta.features.yin) {
      const base = document.createElement('canvas');
      base.width = outW;
      base.height = outH;
      const bctx = base.getContext('2d');
      setup(bctx);
      drawYinBase(bctx, state);
      bctx.restore();
      bctx.save();
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.globalCompositeOperation = 'destination-out';
      bctx.drawImage(normal, 0, 0);
      bctx.restore();
      layer = base;
      lctx = bctx;
    }

    applyInkTexture(lctx, outW, outH, view, state);

    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, outW, outH);
    ctx.globalAlpha = clamp((state.opacity ?? 100) / 100, 0.05, 1);
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = 1;

    return { outW, outH };
  }

  /* ========================================================================
     五、应用状态
     ======================================================================== */

  let state = null;
  let el = {};
  let stageBg = 'checker';
  let renderRaf = 0;
  let resizeRaf = 0;
  let exportSize = 3000;
  let exportBg = 'transparent';
  let exportBusy = false;
  let copyBusy = false;
  // 预览命中检测 / 拖动状态
  let layerBoxes = [];
  let renderMetrics = {};
  let activeLayerKey = null;
  let dragState = null;

  function createStateFromPreset(preset, prevSeed) {
    const meta = STYLES[preset.style];
    const d = meta.defaults;
    const mode = preset.colorMode || 'red';
    const colors = { red: PALETTES.red[0].hex, blue: PALETTES.blue[0].hex };
    colors[mode] = normalizeHex(preset.color || PALETTES[mode][0].hex);

    const texts = Object.assign(
      { topArc: '', centerText: '', bottomArc: '', bottomText: '', mainText: '', topSmall: '', bottomSmall: '' },
      preset.texts || {}
    );
    const sizes = Object.assign({}, d.sizes, preset.sizes || {});

    return {
      style: preset.style,
      activePresetId: preset.id || null,
      presetName: preset.name || '自定义',
      colorMode: mode,
      colors,
      color: colors[mode],
      texts,
      sizes,
      font: preset.font || d.font,
      weight: preset.weight || d.weight || 'bold',
      letterSpacing: preset.letterSpacing ?? d.letterSpacing,
      borderWidth: preset.borderWidth ?? d.borderWidth,
      innerRing: preset.innerRing ?? d.innerRing,
      star: preset.star ?? d.star,
      starSize: preset.starSize ?? d.starSize,
      layout: preset.layout ?? d.layout,
      yin: preset.yin ?? d.yin,
      roughness: preset.roughness ?? d.roughness,
      rotation: preset.rotation ?? d.rotation,
      opacity: preset.opacity ?? d.opacity,
      squeeze: preset.squeeze ?? d.squeeze ?? true,
      offsets: {},
      seed: prevSeed ?? 20270101
    };
  }

  /* ========================================================================
     六、图标与控件 HTML 生成
     ======================================================================== */

  function styleIcon(style) {
    const wrap = (inner) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
    switch (style) {
      case 'round':
        return wrap(`
          <circle cx="24" cy="24" r="18.5" stroke-width="3.2"/>
          <path d="M11.6 21.2a13.6 13 0 0 1 24.8 0" stroke-width="1.9" stroke-dasharray="2.2 3.1"/>
          <path d="M14.6 32.8a13.6 13 0 0 0 18.8 0" stroke-width="1.9" stroke-dasharray="2.2 3.1"/>
          <path d="M24 15.6l2.15 4.35 4.8.7-3.48 3.38.82 4.78L24 26.56l-4.29 2.25.82-4.78-3.48-3.38 4.8-.7z" fill="currentColor" stroke="none"/>`);
      case 'double':
        return wrap(`
          <circle cx="24" cy="24" r="19" stroke-width="2.9"/>
          <circle cx="24" cy="24" r="15.3" stroke-width="1.4"/>
          <path d="M13.9 23a10.2 10.2 0 0 1 20.2 0" stroke-width="1.7" stroke-dasharray="1.7 2.6"/>
          <path d="M14.5 30.6a10.2 10.2 0 0 0 19 0" stroke-width="1.7" stroke-dasharray="1.7 2.6"/>
          <path d="M24 18.2l1.75 3.5 3.86.56-2.8 2.72.66 3.85L24 27l-3.47 1.83.66-3.85-2.8-2.72 3.86-.56z" fill="currentColor" stroke="none"/>`);
      case 'oval':
        return wrap(`
          <ellipse cx="24" cy="24" rx="20" ry="14" stroke-width="2.8"/>
          <path d="M9.6 21.6c3.4-5 8.3-7.6 14.4-7.6s11 2.6 14.4 7.6" stroke-width="1.7" stroke-dasharray="2 2.8"/>
          <path d="M12.6 28c2.9 3.1 6.7 4.7 11.4 4.7s8.5-1.6 11.4-4.7" stroke-width="1.7" stroke-dasharray="2 2.8"/>
          <path d="M18.4 24.2h11.2" stroke-width="2.6"/>`);
      case 'square':
        return wrap(`
          <rect x="6.5" y="6.5" width="35" height="35" rx="4.5" stroke-width="3"/>
          <path d="M14 17.4h20M14 24h20M14 30.6h13" stroke-width="2.3"/>`);
      case 'name':
        return wrap(`
          <rect x="6.5" y="6.5" width="35" height="35" rx="3.5" stroke-width="3"/>
          <g fill="currentColor" stroke="none">
            <rect x="25.8" y="12.2" width="8.4" height="8.4" rx="1.6"/>
            <rect x="25.8" y="27.4" width="8.4" height="8.4" rx="1.6" opacity=".76"/>
            <rect x="13.8" y="12.2" width="8.4" height="8.4" rx="1.6" opacity=".5"/>
            <rect x="13.8" y="27.4" width="8.4" height="8.4" rx="1.6" opacity=".32"/>
          </g>`);
      case 'rect':
        return wrap(`
          <rect x="4.5" y="12" width="39" height="24" rx="4.5" stroke-width="3"/>
          <path d="M12.5 21h23M12.5 27.6h15" stroke-width="2.3"/>`);
      case 'bilingual':
        return wrap(`
          <circle cx="24" cy="24" r="19" stroke-width="2.7"/>
          <circle cx="24" cy="24" r="15.6" stroke-width="1.3"/>
          <path d="M14 21.6a10.2 10.2 0 0 1 20 0" stroke-width="1.6" stroke-dasharray="1.7 2.6"/>
          <path d="M14.6 31.2a10.2 10.2 0 0 0 18.8 0" stroke-width="1.6" stroke-dasharray="1.7 2.6"/>
          <text x="24" y="26.9" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="9.2" font-weight="700" fill="currentColor" stroke="none" letter-spacing=".2">EN</text>`);
      case 'flower':
        return wrap(`
          <circle cx="24" cy="24" r="19.2" stroke-width="3.4" stroke-dasharray="3 3.5"/>
          <circle cx="24" cy="24" r="14" stroke-width="1.8"/>
          <path d="M24 18.2l1.75 3.5 3.86.56-2.8 2.72.66 3.85L24 27l-3.47 1.83.66-3.85-2.8-2.72 3.86-.56z" fill="currentColor" stroke="none"/>`);
      default:
        return wrap(`<circle cx="24" cy="24" r="18" stroke-width="3"/>`);
    }
  }

  function fieldHtml(f) {
    const value = state.texts[f.key] ?? '';
    const count = Array.from(String(value).replace(/\n/g, '')).length;
    const max = f.max || 30;
    const common = `id="f_${f.key}" data-text="${f.key}" maxlength="${max}" placeholder="${escapeHtml(f.ph || '')}" autocomplete="off" spellcheck="false"`;
    const control = f.multiline
      ? `<textarea ${common} rows="2">${escapeHtml(value)}</textarea>`
      : `<input type="text" ${common} value="${escapeHtml(value)}">`;
    return `<div class="field">
      <div class="field-head">
        <label for="f_${f.key}">${f.label}</label>
        <span class="char-count" data-count="${f.key}">${count}/${max}</span>
      </div>
      ${control}
      ${f.hint ? `<p class="field-hint">${f.hint}</p>` : ''}
    </div>`;
  }

  function rangeRowHtml(o) {
    return `<div class="range-row ${o.extraClass || ''}">
      <div class="range-head">
        <label for="${o.id}">${o.label}</label>
        <output id="${o.id}_out" for="${o.id}">${o.value}${o.unit || ''}</output>
      </div>
      <input type="range" id="${o.id}" data-bind="${o.bind}" data-unit="${o.unit || ''}" min="${o.min}" max="${o.max}" step="${o.step || 1}" value="${o.value}">
    </div>`;
  }

  function switchRowHtml(label, desc, bind, checked) {
    return `<label class="switch-row">
      <span class="switch-copy">
        <span class="toggle-label">${label}</span>
        <span class="toggle-desc">${desc}</span>
      </span>
      <input type="checkbox" class="switch" data-bind="${bind}" ${checked ? 'checked' : ''}>
    </label>`;
  }

  function buildStyleGrid() {
    el.styleGrid.innerHTML = STYLE_ORDER.map((style) => {
      const meta = STYLES[style];
      return `<button type="button" class="style-tile" data-style="${style}" title="${meta.name}：${meta.tag}">
        <span class="tile-icon">${styleIcon(style)}</span>
        <span class="tile-name">${meta.name}</span>
      </button>`;
    }).join('');
  }

  function buildPresetList() {
    el.presetList.innerHTML = PRESETS.map((p) => {
      const meta = STYLES[p.style];
      const color = normalizeHex(p.color || PALETTES[p.colorMode || 'red'][0].hex);
      return `<button type="button" class="preset-item" data-preset="${p.id}" title="套用模板：${escapeHtml(p.name)}">
        <span class="mini-seal" style="background:${color}">印</span>
        <span class="preset-name">${escapeHtml(p.name)}</span>
        <span class="preset-tag">${meta.tag}</span>
      </button>`;
    }).join('');
  }

  function rebuildFontOptions() {
    const groups = new Map();
    FONTS.forEach((f) => {
      if (!groups.has(f.group)) groups.set(f.group, []);
      groups.get(f.group).push(f);
    });
    let html = '';
    for (const [group, list] of groups.entries()) {
      html += `<optgroup label="${escapeHtml(group)}">`;
      html += list.map((f) => `<option value="${f.key}">${escapeHtml(f.name)}</option>`).join('');
      html += '</optgroup>';
    }
    el.fontSelect.innerHTML = html;
    if (state) el.fontSelect.value = state.font;
  }

  function updateStyleActive() {
    $$('.style-tile', el.styleGrid).forEach((b) => b.classList.toggle('active', b.dataset.style === state.style));
  }

  function updatePresetActive() {
    $$('.preset-item', el.presetList).forEach((b) => b.classList.toggle('active', b.dataset.preset === state.activePresetId));
  }

  function updateStageTitles() {
    el.stageStyleName.textContent = STYLES[state.style].name;
    el.stagePresetName.textContent = state.presetName;
    el.stagePresetName.classList.toggle('is-custom', state.activePresetId === null);
  }

  function updateFootInfo() {
    if (!state) return;
    const view = getOutputView(state);
    el.footDims.textContent = `3000 × ${Math.round(3000 * view.h / view.w)} px`;
  }

  function updateCount(key) {
    const meta = STYLES[state.style];
    const f = meta.fields.find((x) => x.key === key);
    if (!f) return;
    const node = el.contentFields.querySelector(`[data-count="${key}"]`);
    if (!node) return;
    const n = Array.from(String(state.texts[key] ?? '').replace(/\n/g, '')).length;
    node.textContent = `${n}/${f.max}`;
    node.classList.toggle('at-limit', n >= f.max);
  }

  /* ========================================================================
     七、界面同步与交互
     ======================================================================== */

  function buildInspectorDynamic() {
    const meta = STYLES[state.style];
    const d = meta.defaults;

    el.contentFields.innerHTML = meta.fields.map(fieldHtml).join('');

    el.sizeSliders.innerHTML = meta.sizes.map((sz) => rangeRowHtml({
      id: 'r_size_' + sz.key, label: sz.label, bind: 'sizes.' + sz.key,
      min: sz.min, max: sz.max, step: 1, value: state.sizes[sz.key], unit: ' px'
    })).join('');

    let html = '';
    if (meta.features.star) {
      html += switchRowHtml('五角星', '中心五角星图案', 'star', state.star);
      html += rangeRowHtml({
        id: 'r_starSize', label: '五角星大小', bind: 'starSize',
        min: d.starMin, max: d.starMax, step: 1, value: state.starSize, unit: ' px', extraClass: 'sub-range'
      });
    }
    if (meta.features.innerRing) {
      html += switchRowHtml(meta.features.innerRingLabel || '内圈细线', '在边框内侧增加一道细线', 'innerRing', state.innerRing);
    }
    if (meta.features.layout) {
      html += `<div class="switch-row layout-row">
        <div class="switch-copy">
          <span class="toggle-label">文字排布</span>
          <span class="toggle-desc">横排自动分行，竖排按右起竖读</span>
        </div>
        <div class="mini-seg compact" id="layoutSeg" role="group" aria-label="文字排布">
          <button type="button" data-layout="horizontal" class="${state.layout === 'vertical' ? '' : 'active'}">横排</button>
          <button type="button" data-layout="vertical" class="${state.layout === 'vertical' ? 'active' : ''}">竖排</button>
        </div>
      </div>`;
    }
    if (meta.features.arc) {
      html += switchRowHtml('弧字长体压缩', '弧上文字排不下时先横向收窄，字号保持饱满', 'squeeze', state.squeeze !== false);
    }
    if (meta.features.yin) {
      html += switchRowHtml('阴刻白文', '实底白字，适合名章与闲章', 'yin', state.yin);
    }
    el.geometryControls.innerHTML = html;

    el.r_borderWidth.min = d.borderMin;
    el.r_borderWidth.max = d.borderMax;
  }

  function syncColorUI() {
    const mode = state.colorMode;
    const color = normalizeHex(state.colors[mode]);
    state.color = color;
    el.app.dataset.mode = mode;
    document.body.dataset.mode = mode;

    $$('button', el.colorModeSeg).forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));

    const palette = PALETTES[mode];
    if (el.swatchRow.dataset.mode !== mode) {
      el.swatchRow.dataset.mode = mode;
      el.swatchRow.innerHTML = palette.map((p) =>
        `<button type="button" class="swatch" data-hex="${p.hex}" style="--c:${p.hex}" title="${p.name} ${p.hex}" aria-label="${p.name} ${p.hex}"></button>`
      ).join('');
    }
    let matched = false;
    $$('.swatch[data-hex]', el.swatchRow).forEach((b) => {
      const on = b.dataset.hex.toUpperCase() === color;
      if (on) matched = true;
      b.classList.toggle('active', on);
    });
    el.customSwatch.classList.toggle('active', !matched);
    if (el.customColor.value.toUpperCase() !== color) el.customColor.value = color.toLowerCase();

    const name = colorNameFor(mode, color);
    el.colorName.textContent = name;
    el.colorHex.textContent = color;

    el.footInkDot.style.background = color;
    el.footInkName.textContent = name;
    el.footInkHex.textContent = color;
  }

  function paintRange(inp) {
    const min = Number(inp.min) || 0;
    const max = Number(inp.max) || 100;
    const v = Number(inp.value);
    const p = clamp(((v - min) / (max - min || 1)) * 100, 0, 100);
    inp.style.setProperty('--p', p.toFixed(1) + '%');
    const out = document.getElementById(inp.id + '_out');
    if (out) out.textContent = `${v}${inp.dataset.unit || ''}`;
  }

  function updateStarControlState() {
    const range = el.geometryControls.querySelector('#r_starSize');
    if (!range) return;
    const row = range.closest('.range-row');
    const disabled = !state.star;
    range.disabled = disabled;
    if (row) row.classList.toggle('is-disabled', disabled);
  }

  function syncAllControls() {
    const meta = STYLES[state.style];

    syncColorUI();

    el.fontSelect.value = state.font;
    $$('button', el.weightSeg).forEach((b) => b.classList.toggle('active', b.dataset.weight === state.weight));

    el.row_letterSpacing.hidden = state.style === 'name';

    $$('input[type="range"][data-bind]', el.inspector).forEach((inp) => {
      const v = getPath(state, inp.dataset.bind);
      if (typeof v === 'number' && !Number.isNaN(v)) inp.value = v;
      paintRange(inp);
    });

    $$('input[type="checkbox"][data-bind]', el.inspector).forEach((cb) => {
      cb.checked = !!getPath(state, cb.dataset.bind);
    });
    updateStarControlState();

    $$('#layoutSeg button', el.inspector).forEach((b) => b.classList.toggle('active', b.dataset.layout === state.layout));

    meta.fields.forEach((f) => {
      const inp = el.contentFields.querySelector(`[data-text="${f.key}"]`);
      if (inp) inp.value = state.texts[f.key] ?? '';
      updateCount(f.key);
    });

    updateStageTitles();
    updateFootInfo();
    updateStyleActive();
    updatePresetActive();
    updateResetPosBtn();
  }

  function markCustom() {
    if (state.activePresetId !== null || state.presetName !== '自定义') {
      state.activePresetId = null;
      state.presetName = '自定义';
      updatePresetActive();
      updateStageTitles();
    }
  }

  function applyPreset(preset, opts = {}) {
    const seed = opts.seed ?? (state ? state.seed : 20270101);
    state = createStateFromPreset(preset, seed);
    activeLayerKey = null;
    dragState = null;
    buildInspectorDynamic();
    syncAllControls();
    scheduleRender();
  }

  function applyPresetById(id) {
    const p = PRESETS.find((x) => x.id === id);
    if (p) applyPreset(p, { seed: state ? state.seed : 20270101 });
  }

  /* ---------- 预览调度 ---------- */

  function scheduleRender() {
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => {
      renderRaf = 0;
      updateFootInfo();
      fitPreview();
    });
  }

  function fitPreview() {
    if (!state) return;
    const view = getOutputView(state);
    const rect = el.stageMain.getBoundingClientRect();
    const availW = Math.max(180, rect.width - 72);
    const availH = Math.max(160, rect.height - 44);
    const maxDim = rect.width < 640 ? 580 : 690;
    let scale = Math.min(availW / view.w, availH / view.h, maxDim / Math.max(view.w, view.h));
    scale = Math.max(0.1, scale);

    const cssW = Math.max(120, Math.round(view.w * scale));
    const cssH = Math.max(80, Math.round(view.h * scale));
    el.canvasHolder.style.width = cssW + 'px';
    el.canvasHolder.style.height = cssH + 'px';
    el.previewCanvas.style.width = cssW + 'px';
    el.previewCanvas.style.height = cssH + 'px';

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const outW = clamp(Math.round(cssW * dpr), 900, 1600);
    renderStamp(el.previewCanvas, outW, state);
    paintLayerHighlight();
    updateSizeHints();
  }

  /* ---------- 预览可拖动图层：命中框、选中高亮、实际字号提示 ---------- */

  const SIZE_LAYER_MAP = {
    top: ['topArc'], center: ['centerText'], bottom: ['bottomArc'], bottomText: ['bottomText'],
    main: ['mainText'], small: ['topSmall', 'bottomSmall']
  };

  function updateSizeHints() {
    if (!state) return;
    const meta = STYLES[state.style];
    meta.sizes.forEach((sz) => {
      const out = document.getElementById('r_size_' + sz.key + '_out');
      if (!out) return;
      const wanted = Math.round(state.sizes[sz.key]);
      const vals = [];
      (SIZE_LAYER_MAP[sz.key] || []).forEach((k) => {
        if (renderMetrics[k] != null) vals.push(renderMetrics[k]);
      });
      if (!vals.length) {
        out.textContent = `${wanted} px`;
        out.classList.remove('is-fitted');
        return;
      }
      const uniq = Array.from(new Set(vals));
      const shrunk = uniq.some((v) => v < wanted - 2);
      if (!shrunk) {
        out.textContent = `${wanted} px`;
        out.classList.remove('is-fitted');
      } else {
        out.textContent = `${wanted} → ${uniq.join('/')} px`;
        out.classList.add('is-fitted');
      }
    });
  }

  function basePointToOut(x, y) {
    const view = getOutputView(state);
    const cw = el.previewCanvas.width, ch = el.previewCanvas.height;
    const scale = cw / view.w;
    let dx = (x - view.baseW / 2) * scale;
    let dy = (y - view.baseH / 2) * scale;
    if (view.rot) {
      const c = Math.cos(view.rot), s = Math.sin(view.rot);
      const rx = dx * c - dy * s, ry = dx * s + dy * c;
      dx = rx; dy = ry;
    }
    return { x: cw / 2 + dx, y: ch / 2 + dy };
  }

  function clientToBase(clientX, clientY) {
    const rect = el.previewCanvas.getBoundingClientRect();
    const view = getOutputView(state);
    const cw = el.previewCanvas.width, ch = el.previewCanvas.height;
    const ox = (clientX - rect.left) / Math.max(1, rect.width) * cw;
    const oy = (clientY - rect.top) / Math.max(1, rect.height) * ch;
    const scale = cw / view.w;
    let px = (ox - cw / 2) / scale;
    let py = (oy - ch / 2) / scale;
    if (view.rot) {
      const c = Math.cos(view.rot), s = Math.sin(view.rot);
      const rx = px * c + py * s, ry = -px * s + py * c;
      px = rx; py = ry;
    }
    return { x: px + view.baseW / 2, y: py + view.baseH / 2 };
  }

  function hitLayerAt(pt) {
    for (let i = layerBoxes.length - 1; i >= 0; i--) {
      const b = layerBoxes[i];
      if (pt.x >= b.x0 && pt.x <= b.x1 && pt.y >= b.y0 && pt.y <= b.y1) return b;
    }
    return null;
  }

  function paintLayerHighlight() {
    const key = dragState ? dragState.key : activeLayerKey;
    if (!key || !layerBoxes.length) return;
    const box = layerBoxes.find((b) => b.key === key);
    if (!box) return;
    const pts = [
      basePointToOut(box.x0, box.y0), basePointToOut(box.x1, box.y0),
      basePointToOut(box.x1, box.y1), basePointToOut(box.x0, box.y1)
    ];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pts.forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    const c = el.previewCanvas.getContext('2d');
    const lw = Math.max(1.5, el.previewCanvas.width * 0.004);
    const pad = lw * 2;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 0.58;
    c.strokeStyle = state.color;
    c.lineWidth = lw;
    c.setLineDash([lw * 2.8, lw * 2.2]);
    c.strokeRect(x0 - pad, y0 - pad, (x1 - x0) + pad * 2, (y1 - y0) + pad * 2);
    c.restore();
  }

  function offsetCount() {
    if (!state || !state.offsets) return 0;
    return Object.keys(state.offsets).filter((k) => {
      const o = state.offsets[k];
      return o && (Math.abs(o.x || 0) > 0.01 || Math.abs(o.y || 0) > 0.01);
    }).length;
  }

  function updateResetPosBtn() {
    if (!el.btnResetPos) return;
    el.btnResetPos.hidden = offsetCount() === 0;
  }

  function resetAllOffsets(silent) {
    if (!state) return;
    const had = offsetCount();
    state.offsets = {};
    if (had) {
      if (!silent) toast('已复位全部文字位置');
      updateResetPosBtn();
      markCustom();
      scheduleRender();
    }
  }

  function onCanvasPointerDown(e) {
    if (!state) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const pt = clientToBase(e.clientX, e.clientY);
    const hit = hitLayerAt(pt);
    if (!hit) {
      if (activeLayerKey) { activeLayerKey = null; scheduleRender(); }
      return;
    }
    const cur = (state.offsets && state.offsets[hit.key]) || { x: 0, y: 0 };
    activeLayerKey = hit.key;
    dragState = {
      key: hit.key, baseX: pt.x, baseY: pt.y,
      offX: cur.x || 0, offY: cur.y || 0,
      lastX: cur.x || 0, lastY: cur.y || 0,
      pointerId: e.pointerId, moved: false
    };
    try { el.previewCanvas.setPointerCapture(e.pointerId); } catch (_) { /* 忽略 */ }
    el.previewCanvas.style.cursor = 'grabbing';
    e.preventDefault();
    scheduleRender();
  }

  function onCanvasPointerMove(e) {
    if (!state) return;
    if (dragState && e.pointerId === dragState.pointerId) {
      const pt = clientToBase(e.clientX, e.clientY);
      const nx = clamp(Math.round(dragState.offX + (pt.x - dragState.baseX)), -1200, 1200);
      const ny = clamp(Math.round(dragState.offY + (pt.y - dragState.baseY)), -1200, 1200);
      if (nx !== dragState.lastX || ny !== dragState.lastY) {
        dragState.lastX = nx; dragState.lastY = ny; dragState.moved = true;
        state.offsets = state.offsets || {};
        state.offsets[dragState.key] = { x: nx, y: ny };
        updateResetPosBtn();
        markCustom();
        scheduleRender();
      }
      return;
    }
    if (dragState) return;
    const hit = hitLayerAt(clientToBase(e.clientX, e.clientY));
    const want = hit ? 'grab' : 'default';
    if (el.previewCanvas.style.cursor !== want) el.previewCanvas.style.cursor = want;
  }

  function onCanvasPointerUp(e) {
    if (!dragState) return;
    if (e && e.pointerId !== undefined && e.pointerId !== dragState.pointerId) return;
    try { el.previewCanvas.releasePointerCapture(dragState.pointerId); } catch (_) { /* 忽略 */ }
    const moved = dragState.moved;
    dragState = null;
    el.previewCanvas.style.cursor = 'grab';
    if (moved) scheduleRender();
  }

  function onCanvasDblClick(e) {
    if (!state) return;
    const hit = hitLayerAt(clientToBase(e.clientX, e.clientY));
    if (!hit) return;
    if (state.offsets && state.offsets[hit.key]) {
      delete state.offsets[hit.key];
      updateResetPosBtn();
      markCustom();
      toast(`已复位「${hit.label}」的位置`);
      scheduleRender();
    }
  }

  /* ---------- 交互事件 ---------- */

  function handleInspectorInput(e) {
    const t = e.target;
    if (t.matches('textarea[data-text], input[type="text"][data-text]')) {
      const key = t.dataset.text;
      state.texts[key] = t.value;
      updateCount(key);
      markCustom();
      scheduleRender();
      return;
    }
    if (t.matches('input[type="range"][data-bind]')) {
      setPath(state, t.dataset.bind, Number(t.value));
      paintRange(t);
      markCustom();
      scheduleRender();
      return;
    }
    if (t.id === 'customColor') {
      const hex = normalizeHex(t.value);
      state.colors[state.colorMode] = hex;
      state.color = hex;
      markCustom();
      syncColorUI();
      scheduleRender();
    }
  }

  function handleInspectorChange(e) {
    const t = e.target;
    if (t.matches('input[type="checkbox"][data-bind]')) {
      setPath(state, t.dataset.bind, t.checked);
      if (t.dataset.bind === 'star') updateStarControlState();
      markCustom();
      scheduleRender();
      return;
    }
    if (t.id === 'fontSelect') {
      state.font = t.value;
      markCustom();
      scheduleRender();
    }
  }

  function handleInspectorClick(e) {
    const modeBtn = e.target.closest('#colorModeSeg button[data-mode]');
    if (modeBtn) {
      const mode = modeBtn.dataset.mode;
      if (mode !== state.colorMode) {
        state.colorMode = mode;
        state.color = normalizeHex(state.colors[mode]);
        markCustom();
        syncColorUI();
        scheduleRender();
      }
      return;
    }

    const swatch = e.target.closest('#swatchRow .swatch[data-hex]');
    if (swatch) {
      const hex = normalizeHex(swatch.dataset.hex);
      state.colors[state.colorMode] = hex;
      state.color = hex;
      markCustom();
      syncColorUI();
      scheduleRender();
      return;
    }

    const layoutBtn = e.target.closest('#layoutSeg button[data-layout]');
    if (layoutBtn) {
      state.layout = layoutBtn.dataset.layout;
      $$('#layoutSeg button', el.inspector).forEach((b) => b.classList.toggle('active', b === layoutBtn));
      markCustom();
      scheduleRender();
      return;
    }

    const weightBtn = e.target.closest('#weightSeg button[data-weight]');
    if (weightBtn) {
      state.weight = weightBtn.dataset.weight;
      $$('button', el.weightSeg).forEach((b) => b.classList.toggle('active', b === weightBtn));
      markCustom();
      scheduleRender();
      return;
    }

    if (e.target.closest('#btnStraighten')) {
      state.rotation = 0;
      el.r_rotation.value = 0;
      paintRange(el.r_rotation);
      markCustom();
      scheduleRender();
      return;
    }

    if (e.target.closest('#btnReseed')) {
      state.seed = (Math.random() * 0x7FFFFFFF) | 0;
      markCustom();
      scheduleRender();
      return;
    }

    if (e.target.closest('#btnReset')) {
      const id = STYLE_FIRST_PRESET[state.style] || PRESETS[0].id;
      const p = PRESETS.find((x) => x.id === id) || PRESETS[0];
      applyPreset(p, { seed: state.seed });
      toast(`已重置为「${p.name}」`);
    }
  }

  async function handleFontFile(file) {
    if (!file) return;
    const baseName = file.name.replace(/\.[^.]+$/, '') || '本地字体';
    const family = 'SealFont_' + Date.now();
    const key = 'custom_' + Date.now();
    el.btnUploadFont.disabled = true;
    try {
      const buf = await file.arrayBuffer();
      const face = new FontFace(family, buf);
      await face.load();
      document.fonts.add(face);
      try { await document.fonts.load(`700 40px "${family}"`); } catch (_) { /* 字体本身可能没有粗体，忽略 */ }
      const entry = {
        key, name: `${baseName}（本地）`, group: '已上传字体',
        stack: `"${family}","SimHei","Microsoft YaHei",sans-serif`
      };
      FONTS.push(entry);
      FONT_MAP.set(key, entry);
      state.font = key;
      rebuildFontOptions();
      markCustom();
      scheduleRender();
      toast(`已载入本地字体「${baseName}」`);
    } catch (err) {
      console.error(err);
      toast('字体加载失败，请确认文件是有效的 TTF / OTF / WOFF 字体', 'warn');
    } finally {
      el.btnUploadFont.disabled = false;
    }
  }

  /* ---------- 导出 / 复制 / 提示 ---------- */

  function defaultExportBaseName() {
    const base = state.presetName === '自定义' ? STYLES[state.style].name : state.presetName;
    const clean = base.replace(/[\\/:*?"<>|·\s]+/g, '');
    return `电子印章_${clean || '自定义'}_${state.colorMode === 'red' ? '红' : '蓝'}`;
  }

  function updateExportDims() {
    const view = getOutputView(state);
    const h = Math.round(exportSize * view.h / view.w);
    el.exportDims.textContent = `${exportSize} × ${h} px`;
  }

  function renderExportThumb() {
    const view = getOutputView(state);
    const s = 68 / Math.max(view.w, view.h);
    el.exportThumb.style.width = Math.max(12, Math.round(view.w * s)) + 'px';
    el.exportThumb.style.height = Math.max(12, Math.round(view.h * s)) + 'px';
    renderStamp(el.exportThumb, 420, state);
  }

  function openExportModal() {
    const checked = $('input[name="exportSize"]:checked', el.exportSizes);
    if (checked) exportSize = Number(checked.value) || exportSize;
    exportBg = exportBg || 'transparent';
    updateExportDims();
    el.exportStampName.textContent = state.presetName === '自定义'
      ? `${STYLES[state.style].name} · 自定义`
      : state.presetName;
    const colorLabel = state.colorMode === 'red' ? '红色印泥' : '蓝色印泥';
    el.exportStampInfo.textContent = `${STYLES[state.style].name} · ${colorLabel} · ${colorNameFor(state.colorMode, state.colors[state.colorMode])}`;
    renderExportThumb();
    el.exportFilename.value = defaultExportBaseName();
    el.exportModal.classList.add('open');
    el.exportModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setTimeout(() => el.modalClose.focus(), 80);
  }

  function closeExportModal() {
    el.exportModal.classList.remove('open');
    el.exportModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  async function doExport() {
    if (exportBusy) return;
    exportBusy = true;
    const btn = el.btnDoExport;
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span><span>正在生成…</span>';
    try {
      // 让按钮状态先绘制出来，再执行高分辨率渲染
      await new Promise((resolve) => setTimeout(resolve, 30));
      const tmp = document.createElement('canvas');
      const { outW, outH } = renderStamp(tmp, exportSize, state);
      let finalCanvas = tmp;
      if (exportBg === 'white') {
        finalCanvas = document.createElement('canvas');
        finalCanvas.width = outW;
        finalCanvas.height = outH;
        const c = finalCanvas.getContext('2d');
        c.fillStyle = '#FFFFFF';
        c.fillRect(0, 0, outW, outH);
        c.drawImage(tmp, 0, 0);
      }
      const blob = await new Promise((resolve, reject) => {
        finalCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
      });
      let name = (el.exportFilename.value || defaultExportBaseName()).trim().replace(/[\\/:*?"<>|]+/g, '_').replace(/\.png$/i, '');
      if (!name) name = '电子印章';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      closeExportModal();
      toast(`已导出 ${outW} × ${outH} px 印章（${formatBytes(blob.size)}）`);
    } catch (err) {
      console.error(err);
      toast('导出失败，请重试或更换浏览器', 'warn');
    } finally {
      exportBusy = false;
      btn.disabled = false;
      btn.innerHTML = original;
    }
  }

  async function copyStamp() {
    if (copyBusy) return;
    copyBusy = true;
    const btn = el.btnCopy;
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner dark"></span><span>复制中…</span>';
    try {
      const tmp = document.createElement('canvas');
      renderStamp(tmp, 1200, state);
      const blob = await new Promise((resolve, reject) => {
        tmp.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
      });
      if (!navigator.clipboard || typeof ClipboardItem === 'undefined') throw new Error('clipboard unsupported');
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      toast('印章图像已复制到剪贴板，可直接粘贴使用');
    } catch (err) {
      console.warn(err);
      toast('当前浏览器环境不支持复制图像，请改用「导出印章」保存 PNG', 'warn');
    } finally {
      copyBusy = false;
      btn.disabled = false;
      btn.innerHTML = original;
    }
  }

  function toast(message, type = 'ok') {
    const node = document.createElement('div');
    node.className = 'toast' + (type === 'warn' ? ' warn' : '');
    const icon = type === 'warn'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8v5"/><circle cx="12" cy="16.6" r=".9" fill="currentColor" stroke="none"/><path d="M10.3 4.9L3.2 17.2A1.9 1.9 0 0 0 4.9 20h14.2a1.9 1.9 0 0 0 1.7-2.8L13.7 4.9a1.9 1.9 0 0 0-3.4 0z"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    node.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
    el.toastWrap.appendChild(node);
    while (el.toastWrap.children.length > 3) el.toastWrap.firstElementChild.remove();
    requestAnimationFrame(() => node.classList.add('show'));
    setTimeout(() => {
      node.classList.remove('show');
      setTimeout(() => node.remove(), 320);
    }, 3200);
  }

  /* ---------- 初始化 ---------- */

  function cacheDom() {
    el = {
      app: $('#app'),
      styleGrid: $('#styleGrid'),
      presetList: $('#presetList'),
      stageMain: $('#stageMain'),
      stageStyleName: $('#stageStyleName'),
      stagePresetName: $('#stagePresetName'),
      canvasHolder: $('#canvasHolder'),
      previewCanvas: $('#previewCanvas'),
      footInkDot: $('#footInkDot'),
      footInkName: $('#footInkName'),
      footInkHex: $('#footInkHex'),
      footDims: $('#footDims'),
      bgSeg: $('#bgSeg'),
      btnResetPos: $('#btnResetPos'),
      inspector: $('#inspector'),
      colorModeSeg: $('#colorModeSeg'),
      swatchRow: $('#swatchRow'),
      customSwatch: $('#customSwatch'),
      customColor: $('#customColor'),
      colorName: $('#colorName'),
      colorHex: $('#colorHex'),
      contentFields: $('#contentFields'),
      fontSelect: $('#fontSelect'),
      weightSeg: $('#weightSeg'),
      btnUploadFont: $('#btnUploadFont'),
      fontFile: $('#fontFile'),
      row_letterSpacing: $('#row_letterSpacing'),
      sizeSliders: $('#sizeSliders'),
      r_borderWidth: $('#r_borderWidth'),
      geometryControls: $('#geometryControls'),
      r_rotation: $('#r_rotation'),
      r_roughness: $('#r_roughness'),
      r_opacity: $('#r_opacity'),
      btnStraighten: $('#btnStraighten'),
      btnReseed: $('#btnReseed'),
      btnReset: $('#btnReset'),
      btnCopy: $('#btnCopy'),
      btnExport: $('#btnExport'),
      exportModal: $('#exportModal'),
      exportSizes: $('#exportSizes'),
      exportDims: $('#exportDims'),
      exportBgSeg: $('#exportBgSeg'),
      exportThumb: $('#exportThumb'),
      exportStampName: $('#exportStampName'),
      exportStampInfo: $('#exportStampInfo'),
      exportFilename: $('#exportFilename'),
      modalClose: $('#modalClose'),
      modalCancel: $('#modalCancel'),
      btnDoExport: $('#btnDoExport'),
      toastWrap: $('#toastWrap')
    };
  }

  function bindEvents() {
    el.styleGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.style-tile');
      if (!btn) return;
      const style = btn.dataset.style;
      if (style === state.style) return;
      const id = STYLE_FIRST_PRESET[style];
      const preset = PRESETS.find((p) => p.id === id);
      if (preset) applyPreset(preset, { seed: state.seed });
    });

    el.presetList.addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-item');
      if (!btn) return;
      const preset = PRESETS.find((p) => p.id === btn.dataset.preset);
      if (preset) applyPreset(preset, { seed: state.seed });
    });

    el.inspector.addEventListener('input', handleInspectorInput);
    el.inspector.addEventListener('change', handleInspectorChange);
    el.inspector.addEventListener('click', handleInspectorClick);

    el.btnUploadFont.addEventListener('click', () => el.fontFile.click());
    el.fontFile.addEventListener('change', () => {
      const file = el.fontFile.files && el.fontFile.files[0];
      el.fontFile.value = '';
      handleFontFile(file);
    });

    el.bgSeg.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-bg]');
      if (!btn) return;
      stageBg = btn.dataset.bg;
      $$('button', el.bgSeg).forEach((b) => b.classList.toggle('active', b === btn));
      el.canvasHolder.className = 'canvas-holder bg-' + stageBg;
    });

    el.previewCanvas.addEventListener('pointerdown', onCanvasPointerDown);
    el.previewCanvas.addEventListener('pointermove', onCanvasPointerMove);
    el.previewCanvas.addEventListener('pointerup', onCanvasPointerUp);
    el.previewCanvas.addEventListener('pointercancel', onCanvasPointerUp);
    el.previewCanvas.addEventListener('lostpointercapture', (e) => { if (dragState) onCanvasPointerUp(e); });
    el.previewCanvas.addEventListener('dblclick', onCanvasDblClick);
    el.btnResetPos.addEventListener('click', () => resetAllOffsets(false));

    el.btnExport.addEventListener('click', openExportModal);
    el.btnCopy.addEventListener('click', copyStamp);

    el.modalClose.addEventListener('click', closeExportModal);
    el.modalCancel.addEventListener('click', closeExportModal);
    el.exportModal.addEventListener('mousedown', (e) => {
      if (e.target === el.exportModal) closeExportModal();
    });

    el.exportSizes.addEventListener('change', (e) => {
      const radio = e.target.closest('input[name="exportSize"]');
      if (!radio) return;
      exportSize = Number(radio.value) || exportSize;
      updateExportDims();
    });

    el.exportBgSeg.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-export-bg]');
      if (!btn) return;
      exportBg = btn.dataset.exportBg;
      $$('button', el.exportBgSeg).forEach((b) => b.classList.toggle('active', b === btn));
    });

    el.btnDoExport.addEventListener('click', doExport);
    el.exportFilename.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); doExport(); }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.exportModal.classList.contains('open')) {
        closeExportModal();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!el.exportModal.classList.contains('open')) openExportModal();
      }
    });

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (resizeRaf) return;
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = 0;
          fitPreview();
        });
      });
      ro.observe(el.stageMain);
    } else {
      window.addEventListener('resize', () => scheduleRender());
    }
  }

  function init() {
    cacheDom();
    buildStyleGrid();
    buildPresetList();
    rebuildFontOptions();
    bindEvents();

    const first = PRESETS.find((p) => p.id === 'gongzhang') || PRESETS[0];
    applyPreset(first, { seed: 20270101 });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { if (state) scheduleRender(); });
    }

    // 轻量调试接口（供自动化测试与二次开发使用）
    window.__seal = {
      getState: () => state,
      applyPreset: applyPresetById,
      renderToCanvas: (canvas, outW) => renderStamp(canvas, outW, state),
      fitPreview
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
