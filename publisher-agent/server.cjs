#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright-core');
const { AI_CURSOR_INIT_SCRIPT } = require('./ai-cursor.cjs');

const PORT = Number(process.env.GS_AGENT_PORT || 17890);
const HOST = '127.0.0.1';
const PUBLISH_URL = 'https://creator.xiaohongshu.com/publish/publish';
const SITE_URL = (process.env.GS_SITE_URL || 'https://www.liuliuliu.me').replace(/\/+$/, '');
const PROJECT_ROOT = path.resolve(__dirname, '..');
const PROFILE_DIR = process.env.GS_PROFILE_DIR || path.join(PROJECT_ROOT, 'logs', 'xhs-demo-profile');

function detectChrome() {
  const candidates = [
    process.env.GS_CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidates.find((item) => fs.existsSync(item)) || '';
}

const chromePath = detectChrome();

function listProfileProcessPids() {
  try {
    const output =
      process.platform === 'win32'
        ? execFileSync(
            'powershell.exe',
            [
              '-NoProfile',
              '-Command',
              'Get-CimInstance Win32_Process | ForEach-Object { "$($_.ProcessId) $($_.CommandLine)" }',
            ],
            { encoding: 'utf8', windowsHide: true },
          )
        : execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' });
    const marker = '--user-data-dir=' + PROFILE_DIR;
    const profileBase = path.basename(PROFILE_DIR);
    const pids = [];
    for (const rawLine of String(output).split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line.includes('--user-data-dir=')) continue;
      const matchesProfile =
        line.includes(marker) ||
        line.includes(PROFILE_DIR) ||
        (profileBase && line.includes(profileBase));
      if (!matchesProfile) continue;
      const match = line.match(/^(\d+)\s+/);
      if (!match) continue;
      const pid = Number(match[1]);
      if (!pid || pid === process.pid || pid === process.ppid) continue;
      pids.push(pid);
    }
    return Array.from(new Set(pids));
  } catch (e) {
    return [];
  }
}

function cleanupProfileLocks() {
  for (const name of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) {
    try {
      fs.rmSync(path.join(PROFILE_DIR, name), { force: true });
    } catch (e) {
      /* ignore */
    }
  }
}

async function closeStaleChrome() {
  const pids = listProfileProcessPids();
  if (!pids.length) {
    cleanupProfileLocks();
    return false;
  }
  console.log('[准备] 检测到占用登录资料目录的 Chrome（pid=' + pids.join(',') + '），先关闭再启动…');
  for (const pid of pids) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch (e) {
      /* ignore */
    }
  }
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const rest = listProfileProcessPids();
  for (const pid of rest) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch (e) {
      /* ignore */
    }
  }
  if (rest.length) {
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  cleanupProfileLocks();
  return true;
}

const ALLOWED_ORIGIN_RES = [
  /^https:\/\/golden-stalk[a-z0-9-]*\.vercel\.app$/i,
  /^https:\/\/(www\.)?liuliuliu\.me$/i,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i,
];
const extraOrigins = String(process.env.GS_ALLOWED_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

function isAllowedOrigin(origin) {
  if (extraOrigins.includes(origin)) {
    return true;
  }
  return ALLOWED_ORIGIN_RES.some((re) => re.test(origin));
}

const nowTime = () =>
  new Date().toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

let context = null;
let page = null;
let running = false;
let closingByService = false;
let job = { active: false, phase: 'idle', message: '', logs: [], updatedAt: Date.now() };

function update(phase, message, extra) {
  const terminal = phase === 'idle' || phase === 'done' || phase === 'error';
  const logs = message ? [...job.logs, { time: nowTime(), text: message }] : job.logs;
  job = {
    ...job,
    ...(extra || {}),
    phase,
    message,
    logs,
    active: !terminal,
    updatedAt: Date.now(),
  };
  if (message) {
    console.log('[' + phase + '] ' + message);
  }
}

async function closeOldContext() {
  if (!context) {
    return;
  }
  const old = context;
  context = null;
  page = null;
  closingByService = true;
  try {
    await old.close();
  } catch (e) {
    /* ignore */
  }
}

async function downloadImages(images) {
  const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'gs-publish-'));
  const files = [];
  for (let index = 0; index < images.length; index += 1) {
    const image = String(images[index] || '').trim();
    if (!image) {
      continue;
    }
    if (/^https?:\/\//i.test(image)) {
      const res = await fetch(image);
      if (!res.ok) {
        throw new Error('图片下载失败（' + res.status + '）：' + image);
      }
      let ext = path.extname(new URL(image).pathname) || '.jpg';
      if (!/^\.[a-z0-9]+$/i.test(ext)) {
        ext = '.jpg';
      }
      const file = path.join(tempDir, 'image-' + (index + 1) + ext);
      await fsp.writeFile(file, Buffer.from(await res.arrayBuffer()));
      files.push(file);
    } else {
      const clean = image.replace(/^\/+/, '');
      const candidates = [
        path.resolve(PROJECT_ROOT, clean),
        path.resolve(PROJECT_ROOT, 'client', 'public', clean),
        path.resolve(PROJECT_ROOT, 'client', 'public', 'images', clean.replace(/^images\//, '')),
      ];
      const found = candidates.find((item) => fs.existsSync(item));
      if (found) {
        files.push(found);
      } else {
        // 独立运行（没有本地项目素材目录）时，回退到线上站点下载图片
        const url = SITE_URL + '/' + clean;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error('素材文件不存在且线上下载失败（' + res.status + '）：' + image);
        }
        let ext = path.extname(new URL(url).pathname) || '.jpg';
        if (!/^\.[a-z0-9]+$/i.test(ext)) {
          ext = '.jpg';
        }
        const file = path.join(tempDir, 'image-' + (index + 1) + ext);
        await fsp.writeFile(file, Buffer.from(await res.arrayBuffer()));
        files.push(file);
      }
    }
  }
  if (!files.length) {
    throw new Error('缺少图片素材');
  }
  return files;
}

async function setAiCursor(target, active) {
  try {
    await target.evaluate((flag) => {
      if (window.__gsAiCursor) {
        window.__gsAiCursor.setActive(flag);
      }
    }, active);
  } catch (e) {
    /* ignore */
  }
}

async function isLoginPage(target) {
  try {
    if (target.url().includes('/login')) {
      return true;
    }
    const hasPhoneInput = await target.locator('input[placeholder*="手机号"]').count();
    return hasPhoneInput > 0;
  } catch (e) {
    return false;
  }
}

async function isPublished(target) {
  try {
    const url = target.url();
    if (url.includes('/login')) {
      return false;
    }
    if (url.includes('success') || url.includes('note-manager')) {
      return true;
    }
    const text = await target.evaluate(() => document.body.innerText || '');
    return /发布成功|笔记发布成功|发布完成/.test(text);
  } catch (e) {
    return false;
  }
}

const randomBetween = (min, max) => min + Math.random() * (max - min);

async function humanMove(target, x, y) {
  const steps = 8 + Math.floor(Math.random() * 5);
  await target.mouse.move(x, y, { steps });
  await target.waitForTimeout(randomBetween(60, 110));
}

async function humanClickAt(target, x, y) {
  await humanMove(target, x, y);
  await target.mouse.down();
  await target.waitForTimeout(randomBetween(25, 50));
  await target.mouse.up();
  await target.waitForTimeout(randomBetween(90, 160));
}

async function humanClick(target, locator) {
  await (locator.scrollIntoViewIfNeeded ? locator.scrollIntoViewIfNeeded().catch(() => undefined) : Promise.resolve());
  await target.waitForTimeout(randomBetween(80, 140));
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('目标元素不可见，无法点击');
  }
  const x = box.x + box.width * randomBetween(0.35, 0.65);
  const y = box.y + box.height * randomBetween(0.35, 0.65);
  await humanClickAt(target, x, y);
  return { x, y };
}

async function moveToViewportCenter(target, offsetX = 0, offsetY = 0) {
  try {
    const size = await target.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
    await humanMove(target, size.width * 0.5 + offsetX, size.height * 0.45 + offsetY);
  } catch (e) {
    /* ignore */
  }
}

async function scrollPageToBottom(target) {
  try {
    await target.evaluate(() => {
      const scrollEl = (el) => {
        try {
          el.scrollTop = el.scrollHeight;
        } catch (e) {
          el.scrollTop = el.scrollHeight;
        }
      };
      const isScroller = (el) => {
        const style = getComputedStyle(el);
        return (
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          el.scrollHeight > el.clientHeight + 10
        );
      };
      // 小红书发布页：正文在 .editor-content 内部滚动，外层层级是 .publish-page
      const editable = document.querySelector('.tiptap, #post-textarea, .ql-editor, [contenteditable="true"]');
      const editorBox = document.querySelector('.editor-content') || editable;
      if (editorBox && isScroller(editorBox)) scrollEl(editorBox);
      if (editable && editable !== editorBox && isScroller(editable)) scrollEl(editable);
      // 内层编辑器滚动到底后，把编辑器盒子底部对齐到视口底部，保证看不到的正文下半部分与话题区可见
      if (editorBox) {
        try {
          // 居中显示编辑器盒子：底部有「存暂离开 / 发布」悬浮操作栏，对齐视口底部会被挡住
          editorBox.scrollIntoView({ block: 'center', inline: 'nearest' });
        } catch (e) {
          /* ignore */
        }
      }
      const scroller = document.scrollingElement || document.documentElement;
      if (scroller && scroller.scrollHeight > window.innerHeight + 10) {
        window.scrollTo(0, scroller.scrollHeight);
      }
    });
  } catch (e) {
    /* ignore */
  }
}

async function moveToTopicSuggestion(target, tag) {
  const keyword = String(tag || '').replace(/^#/, '').trim();
  if (!keyword) return false;
  try {
    const point = await target.evaluate((kw) => {
      const readText = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
      const norm = (value) => String(value || '').replace(/\s+/g, '').toLowerCase();
      const normKw = norm(kw);
      const matchesKeyword = (el) => {
        const text = readText(el);
        if (!text.startsWith('#')) return false;
        const name = text.replace(/^#+/, '').split(/\s+/)[0];
        return norm(name).startsWith(normKw);
      };
      let targetEl = null;
      const items = Array.from(document.querySelectorAll('.item')).filter((el) => {
        if (!matchesKeyword(el)) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 40 && rect.height > 12 && rect.height < 120;
      });
      if (items.length) {
        targetEl = items.find((el) => el.classList.contains('is-selected')) || items[0];
      } else {
        const scoped = Array.from(document.querySelectorAll('body *')).filter((node) => {
          if (node.children.length > 3) return false;
          const text = readText(node);
          if (!text.startsWith('#') || text.length > 60) return false;
          if (!norm(text.replace(/^#+/, '')).startsWith(normKw)) return false;
          const rect = node.getBoundingClientRect();
          if (rect.width < 12 || rect.height < 12 || rect.height > 88 || rect.width > 560) return false;
          const style = getComputedStyle(node);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
          return true;
        });
        scoped.sort((a, b) => {
          const ra = a.getBoundingClientRect();
          const rb = b.getBoundingClientRect();
          return ra.width * ra.height - rb.width * rb.height;
        });
        targetEl = scoped[0] || null;
      }
      if (!targetEl) {
        // 没有匹配到推荐项时（例如话题带空格或没有下拉），把光标移到正在输入的话题文字处
        try {
          const selection = window.getSelection();
          if (selection && selection.rangeCount > 0) {
            const range = selection.getRangeAt(0).cloneRange();
            range.collapse(false);
            let caretRect = range.getBoundingClientRect();
            if (!caretRect || (caretRect.width === 0 && caretRect.height === 0)) {
              const active = document.activeElement;
              if (active && active.getBoundingClientRect) caretRect = active.getBoundingClientRect();
            }
            if (caretRect && caretRect.width + caretRect.height > 0) {
              return { x: caretRect.left + 2, y: caretRect.top + caretRect.height / 2 };
            }
          }
        } catch (e) {
          /* ignore */
        }
        return null;
      }
      let rect = targetEl.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        try {
          targetEl.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
        } catch (e) {
          /* ignore */
        }
        rect = targetEl.getBoundingClientRect();
      }
      if (rect.width < 12 || rect.height < 12) return null;
      if (rect.top < 0 || rect.bottom > window.innerHeight) return null;
      return {
        x: rect.left + Math.min(rect.width * 0.35, 120),
        y: rect.top + rect.height / 2,
      };
    }, keyword);
    if (!point) return false;
    await humanMove(target, point.x, point.y);
    await target.waitForTimeout(120);
    return true;
  } catch (e) {
    return false;
  }
}

async function clickPublish(target) {
  const host = target.locator('xhs-publish-btn').first();
  await host.waitFor({ state: 'attached', timeout: 15000 });
  await host.scrollIntoViewIfNeeded().catch(() => undefined);
  const box = await host.boundingBox();
  if (!box) {
    throw new Error('未找到发布按钮区域（可能页面结构已变化）');
  }
  const x = box.x + box.width * 0.6;
  const y = box.y + box.height * 0.45;
  await humanMove(target, x, y);
  await target.waitForTimeout(250);
  await target.mouse.down();
  await target.waitForTimeout(randomBetween(55, 110));
  await target.mouse.up();
  await target.waitForTimeout(250);
}

async function gotoWithRetry(target, url) {
  const options = { waitUntil: 'domcontentloaded', timeout: 60000 };
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await target.goto(url, options);
      return;
    } catch (error) {
      lastError = error;
      const message = error instanceof Error ? error.message : String(error);
      console.log('[网络] 打开页面失败（第 ' + attempt + '/3 次）：' + message);
      if (attempt < 3) {
        update('opening', '页面打开失败，正在重试（' + attempt + '/3）…');
        await target.waitForTimeout(1200 * attempt).catch(() => undefined);
        await target.goto('about:blank', { timeout: 10000 }).catch(() => undefined);
        await target.waitForTimeout(400).catch(() => undefined);
      }
    }
  }
  const reason = lastError instanceof Error ? lastError.message : String(lastError || '');
  throw new Error('无法打开小红书发布页，请检查本机网络或代理后重试：' + reason);
}

async function execute(payload) {
  try {
    if (!chromePath) {
      throw new Error('未找到 Google Chrome，请先安装 Chrome 或设置环境变量 GS_CHROME_PATH');
    }
    const files = await downloadImages(payload.images);

    update('launching', '正在启动 Google Chrome…');
    await closeStaleChrome();
    const launchOptions = {
      executablePath: chromePath,
      headless: false,
      viewport: null,
      slowMo: 10,
      args: [
        '--start-maximized',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-blink-features=AutomationControlled',
        '--window-size=1440,960',
        // 默认不走系统代理：本机代理节点不稳定时会让页面连接被重置（ERR_CONNECTION_CLOSED）
        ...(process.env.GS_USE_PROXY ? [] : ['--no-proxy-server']),
      ],
    };
    let launchError = null;
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      try {
        context = await chromium.launchPersistentContext(PROFILE_DIR, launchOptions);
        launchError = null;
        break;
      } catch (error) {
        launchError = error;
        if (attempt < 2) {
          await closeStaleChrome();
          await new Promise((resolve) => setTimeout(resolve, 800));
        }
      }
    }
    if (launchError) {
      throw launchError;
    }
    await context.addInitScript({ content: AI_CURSOR_INIT_SCRIPT });
    context.on('close', () => {
      if (!closingByService && running) {
        running = false;
        update('error', '浏览器窗口被关闭，发布流程已中断', { error: '浏览器窗口被关闭' });
      }
    });

    const pages = context.pages();
    page = pages[0] || (await context.newPage());
    const target = page;
    target.on('dialog', (dialog) => {
      void dialog.dismiss().catch(() => undefined);
    });

    update('opening', '打开小红书创作服务平台发布页…');
    await gotoWithRetry(target, PUBLISH_URL);
    await target.waitForTimeout(2500);
    await moveToViewportCenter(target);

    if (await isLoginPage(target)) {
      const qrSwitch = target.locator('.login-box-container img, .sso-login-wrapper img').first();
      if (await qrSwitch.count().catch(() => 0)) {
        await qrSwitch.click({ timeout: 3000 }).catch(() => undefined);
        await target.waitForTimeout(800);
      }
      await setAiCursor(target, false);
      update(
        'waiting_login',
        '需要登录：请在打开的 Chrome 窗口中用小红书 App 扫码（登录框右上角可切换短信登录），登录后流程会自动继续',
      );
      const deadline = Date.now() + 5 * 60 * 1000;
      while (Date.now() < deadline) {
        await target.waitForTimeout(2000);
        if (!(await isLoginPage(target))) {
          break;
        }
      }
      if (await isLoginPage(target)) {
        throw new Error('等待登录超时（5 分钟），请在窗口中完成登录后重试');
      }
      update('opening', '登录成功，进入图文发布页…');
      await gotoWithRetry(target, PUBLISH_URL);
      await target.waitForTimeout(2500);
    }

    await moveToViewportCenter(target, -40, -30);
    const uploadTabPoint = await target.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.creator-tab'));
      const tab = tabs.find(
        (item) => (item.innerText || '').includes('上传图文') && item.getBoundingClientRect().left > 0,
      );
      if (!tab) return null;
      const rect = tab.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });
    if (uploadTabPoint) {
      await humanClickAt(target, uploadTabPoint.x, uploadTabPoint.y);
    } else {
      await target.evaluate(
        "(() => { const tabs = Array.from(document.querySelectorAll('.creator-tab')); const tab = tabs.find((item) => (item.innerText || '').includes('上传图文') && item.getBoundingClientRect().left > 0); if (tab) tab.click(); })()",
      );
    }
    await target.waitForTimeout(1800);

    update('uploading', '上传图文素材（' + files.length + ' 张图片）…');
    const fileInput = target.locator('input[type="file"][accept*="jpg"]').first();
    await fileInput.waitFor({ state: 'attached', timeout: 30000 });
    await moveToViewportCenter(target, 20, -70);
    await target.waitForTimeout(250);
    await fileInput.setInputFiles(files);
    await target.waitForTimeout(5000);

    const knowButton = target.getByText('我知道了', { exact: true }).first();
    if (
      (await knowButton.count().catch(() => 0)) > 0 &&
      (await knowButton.isVisible().catch(() => false))
    ) {
      await humanClick(target, knowButton).catch(() => undefined);
      await target.waitForTimeout(600);
    }

    const titleInput = target.locator('input[placeholder*="标题"]').first();
    try {
      await titleInput.waitFor({ state: 'visible', timeout: 30000 });
    } catch (e) {
      throw new Error('未找到标题输入框：可能图片上传未完成或页面结构已变化');
    }

    update('filling', '填写标题与正文…');
    const title = Array.from(payload.title.trim()).slice(0, 20).join('');
    await humanClick(target, titleInput);
    await target.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A').catch(() => undefined);
    await target.waitForTimeout(150);
    await target.keyboard.type(title, { delay: randomBetween(25, 45) });
    await target.waitForTimeout(600);

    const editor = target.locator('.tiptap, #post-textarea, .ql-editor, [contenteditable="true"]').first();
    try {
      await editor.waitFor({ state: 'visible', timeout: 15000 });
    } catch (e) {
      throw new Error('未找到正文输入框：页面结构可能已变化');
    }
    await humanClick(target, editor);
    await scrollPageToBottom(target);
    await target.waitForTimeout(200);
    const keepBottom = setInterval(() => {
      void scrollPageToBottom(target);
    }, 700);
    try {
      await target.keyboard.type(payload.body.trim(), { delay: 5 });
    } finally {
      clearInterval(keepBottom);
    }
    await target.waitForTimeout(250);
    await scrollPageToBottom(target);
    await target.waitForTimeout(250);

    for (const rawTag of payload.tags) {
      const tag = String(rawTag || '').trim();
      if (!tag) {
        continue;
      }
      const normalized = tag.startsWith('#') ? tag : '#' + tag;
      await scrollPageToBottom(target);
      await target.waitForTimeout(180);
      await target.keyboard.type(' ' + normalized, { delay: 12 });
      await target.waitForTimeout(600);
      await scrollPageToBottom(target);
      await target.waitForTimeout(180);
      await moveToTopicSuggestion(target, normalized);
      await target.waitForTimeout(180);
      await target.keyboard.press('Space');
      await target.waitForTimeout(300);
      await scrollPageToBottom(target);
      await target.waitForTimeout(150);
    }
    await target.keyboard.press('Escape').catch(() => undefined);
    await target.waitForTimeout(1200);

    await target.waitForTimeout(1200);
    update('publishing', '图文已填好，自动点击「发布」按钮…');
    await clickPublish(target);
    await setAiCursor(target, false);
    const publishDeadline = Date.now() + 60000;
    while (Date.now() < publishDeadline) {
      if (await isPublished(target)) {
        break;
      }
      await target.waitForTimeout(1500);
    }
    if (!(await isPublished(target))) {
      throw new Error('点击发布后未检测到发布成功，请查看 Chrome 窗口中的提示');
    }

    await setAiCursor(target, false);
    update('done', '发布成功，图文已发布到小红书 🎉');
    running = false;
  } catch (error) {
    if (page) {
      await setAiCursor(page, false);
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error('发布失败:', message);
    running = false;
    update('error', '发布失败：' + message, { error: message });
  }
}

async function startJob(payload) {
  if (running) {
    const error = new Error('已有发布流程正在进行，请等待完成');
    error.statusCode = 409;
    throw error;
  }
  if (!payload || payload.platform !== '小红书') {
    throw new Error('发布助手目前仅支持小红书');
  }
  if (!String(payload.title || '').trim() || !String(payload.body || '').trim()) {
    throw new Error('标题和正文不能为空');
  }
  const images = Array.isArray(payload.images) ? payload.images.filter(Boolean) : [];
  if (!images.length) {
    throw new Error('缺少图片素材');
  }

  await closeOldContext();
  running = true;
  closingByService = false;
  job = {
    active: true,
    phase: 'launching',
    message: '',
    logs: [],
    draftId: payload.draftId || '',
    title: payload.title,
    updatedAt: Date.now(),
  };
  update('launching', '正在启动 Google Chrome…');

  const normalized = {
    draftId: payload.draftId || '',
    title: String(payload.title),
    body: String(payload.body),
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    images,
    platform: payload.platform,
  };
  void execute(normalized);
  return job;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      data += chunk;
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin)) {
    console.log('[请求] 拒绝来源: ' + origin);
    sendJson(res, 403, { error: 'origin not allowed' });
    return;
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'content-type');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    res.setHeader('Access-Control-Max-Age', '600');
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', 'http://127.0.0.1');
  if (req.method === 'GET' && url.pathname === '/ping') {
    sendJson(res, 200, {
      ok: true,
      name: 'Golden Stalk Publisher Agent',
      version: '2.2.0',
      features: ['ai-cursor', 'human-mouse', 'topic-click', 'nav-retry', 'stale-chrome-cleanup'],
      active: running,
      phase: job.phase,
    });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/status') {
    sendJson(res, 200, job);
    return;
  }
  if (req.method === 'POST' && url.pathname === '/publish') {
    try {
      const payload = await readJson(req);
      console.log(
        '[请求] 收到发布任务 draftId=' + String(payload && payload.draftId || '') +
          ' platform=' + String(payload && payload.platform || '') +
          ' images=' + (Array.isArray(payload && payload.images) ? payload.images.length : 0) +
          ' origin=' + String(origin || ''),
      );
      const started = await startJob(payload);
      sendJson(res, 200, started);
    } catch (error) {
      const statusCode = error && error.statusCode ? error.statusCode : 400;
      const message = error instanceof Error ? error.message : String(error);
      console.log('[请求] 发布任务被拒绝：' + message);
      sendJson(res, statusCode, { error: message });
    }
    return;
  }
  sendJson(res, 404, { error: 'not found' });
});

server.on('error', (error) => {
  if (error && error.code === 'EADDRINUSE') {
    console.error('端口 ' + PORT + ' 已被占用（可能发布助手已在运行）。');
  } else {
    console.error(error);
  }
  process.exit(1);
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log('Golden Stalk 本机发布助手已启动: http://' + HOST + ':' + PORT);
    console.log('Chrome: ' + (chromePath || '未找到（请安装 Google Chrome 或设置 GS_CHROME_PATH）'));
    console.log('登录资料目录: ' + PROFILE_DIR);
    console.log('保持此窗口开启；首次发布需要在弹出的 Chrome 中扫码登录小红书。');
  });
}

module.exports = { listProfileProcessPids, closeStaleChrome, humanMove, humanClick, humanClickAt, moveToViewportCenter, moveToTopicSuggestion, scrollPageToBottom };
