import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { execFileSync } from 'child_process';
import { existsSync, rmSync } from 'fs';
import { basename, join, resolve } from 'path';
import { chromium, type BrowserContext, type Locator, type Page } from 'playwright-core';
import { AI_CURSOR_INIT_SCRIPT } from './ai-cursor';
import type { StartPublishDemoDto } from './publish-demo.dto';

export type PublishDemoPhase =
  | 'idle'
  | 'launching'
  | 'opening'
  | 'waiting_login'
  | 'uploading'
  | 'filling'
  | 'ready'
  | 'publishing'
  | 'done'
  | 'error';

export interface PublishDemoLog {
  time: string;
  text: string;
}

export interface PublishDemoStatus {
  active: boolean;
  phase: PublishDemoPhase;
  message: string;
  logs: PublishDemoLog[];
  draftId?: string;
  title?: string;
  error?: string;
  updatedAt: number;
}

const PUBLISH_URL = 'https://creator.xiaohongshu.com/publish/publish';
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TERMINAL_PHASES: PublishDemoPhase[] = ['idle', 'done', 'error'];

const nowTime = (): string =>
  new Date().toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min);

async function humanMove(page: Page, x: number, y: number): Promise<void> {
  const steps = 8 + Math.floor(Math.random() * 5);
  await page.mouse.move(x, y, { steps });
  await page.waitForTimeout(randomBetween(60, 110));
}

async function humanClickAt(page: Page, x: number, y: number): Promise<void> {
  await humanMove(page, x, y);
  await page.mouse.down();
  await page.waitForTimeout(randomBetween(25, 50));
  await page.mouse.up();
  await page.waitForTimeout(randomBetween(90, 160));
}

async function humanClick(page: Page, locator: Locator): Promise<void> {
  await locator.scrollIntoViewIfNeeded().catch(() => undefined);
  await page.waitForTimeout(randomBetween(80, 140));
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('目标元素不可见，无法点击');
  }
  const x = box.x + box.width * randomBetween(0.35, 0.65);
  const y = box.y + box.height * randomBetween(0.35, 0.65);
  await humanClickAt(page, x, y);
}

async function moveToViewportCenter(page: Page, offsetX = 0, offsetY = 0): Promise<void> {
  try {
    const size = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
    await humanMove(page, size.width * 0.5 + offsetX, size.height * 0.45 + offsetY);
  } catch {
    /* ignore */
  }
}

async function scrollPageToBottom(page: Page): Promise<void> {
  try {
    await page.evaluate(() => {
      const scrollEl = (el: Element) => {
        const target = el as HTMLElement;
        target.scrollTop = target.scrollHeight;
      };
      const isScroller = (el: Element): boolean => {
        const style = getComputedStyle(el);
        return (
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          el.scrollHeight > el.clientHeight + 10
        );
      };
      // 小红书发布页：正文在 .editor-content 内部滚动，外层层级是 .publish-page
      const editable = document.querySelector(
        '.tiptap, #post-textarea, .ql-editor, [contenteditable="true"]',
      );
      const editorBox = document.querySelector('.editor-content') || editable;
      if (editorBox && isScroller(editorBox)) scrollEl(editorBox);
      if (editable && editable !== editorBox && isScroller(editable)) scrollEl(editable);
      // 内层编辑器滚动到底后，把编辑器盒子底部对齐到视口底部，保证看不到的正文下半部分与话题区可见
      if (editorBox) {
        try {
          // 居中显示编辑器盒子：底部有「存暂离开 / 发布」悬浮操作栏，对齐视口底部会被挡住
          editorBox.scrollIntoView({ block: 'center', inline: 'nearest' });
        } catch {
          /* ignore */
        }
      }
      const scroller = document.scrollingElement || document.documentElement;
      if (scroller && scroller.scrollHeight > window.innerHeight + 10) {
        window.scrollTo(0, scroller.scrollHeight);
      }
    });
  } catch {
    /* ignore */
  }
}

function listProfileProcessPids(profileDir: string): number[] {
  try {
    const output = execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' });
    const pids: number[] = [];
    for (const rawLine of String(output).split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line.includes('--user-data-dir=')) continue;
      if (!line.includes(profileDir) && !line.includes(basename(profileDir))) continue;
      const match = line.match(/^(\d+)\s+/);
      if (!match) continue;
      const pid = Number(match[1]);
      if (!pid || pid === process.pid || pid === process.ppid) continue;
      pids.push(pid);
    }
    return Array.from(new Set(pids));
  } catch {
    return [];
  }
}

function cleanupProfileLocks(profileDir: string): void {
  for (const name of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) {
    try {
      rmSync(join(profileDir, name), { force: true });
    } catch {
      /* ignore */
    }
  }
}

async function closeStaleChrome(profileDir: string): Promise<void> {
  const pids = listProfileProcessPids(profileDir);
  if (!pids.length) {
    cleanupProfileLocks(profileDir);
    return;
  }
  for (const pid of pids) {
    try {
      process.kill(pid, 'SIGTERM');
    } catch {
      /* ignore */
    }
  }
  await new Promise((resolvePromise) => setTimeout(resolvePromise, 1200));
  const rest = listProfileProcessPids(profileDir);
  for (const pid of rest) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      /* ignore */
    }
  }
  if (rest.length) {
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }
  cleanupProfileLocks(profileDir);
}

@Injectable()
export class PublishDemoService {
  private readonly logger = new Logger(PublishDemoService.name);
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private running = false;
  private confirmRequested = false;
  private closingByService = false;
  private run: PublishDemoStatus = {
    active: false,
    phase: 'idle',
    message: '',
    logs: [],
    updatedAt: Date.now(),
  };

  getStatus(): PublishDemoStatus {
    return this.run;
  }

  async start(dto: StartPublishDemoDto): Promise<PublishDemoStatus> {
    if (process.env.VERCEL) {
      throw new BadRequestException('发布演示需要本机 Chrome，请在本地环境使用，Vercel 上不可用');
    }
    if (dto.platform !== '小红书') {
      throw new BadRequestException('发布目前仅支持小红书');
    }
    if (!dto.title.trim() || !dto.body.trim()) {
      throw new BadRequestException('标题和正文不能为空');
    }
    if (this.running) {
      throw new ConflictException('已有发布流程正在进行，请先等待完成或关闭浏览器后重试');
    }
    if (!existsSync(CHROME_PATH)) {
      throw new BadRequestException('未找到 Google Chrome，请确认已安装');
    }

    const files = dto.images.map((image) => {
      const relative = image.replace(/^\/+/, '');
      const candidate = resolve(process.cwd(), 'client', 'public', relative);
      const fallback = resolve(process.cwd(), 'client', 'public', 'images', relative.replace(/^images\//, ''));
      const found = existsSync(candidate) ? candidate : fallback;
      if (!existsSync(found)) {
        throw new BadRequestException(`素材文件不存在：${image}`);
      }
      return found;
    });

    await this.closeOldContext();

    this.running = true;
    this.confirmRequested = false;
    this.closingByService = false;
    this.run = {
      active: true,
      phase: 'launching',
      message: '',
      logs: [],
      draftId: dto.draftId,
      title: dto.title,
      updatedAt: Date.now(),
    };
    this.update('launching', '正在启动 Google Chrome…');

    void this.execute(dto, files);
    return this.run;
  }

  confirm(): PublishDemoStatus {
    if (!this.running || this.run.phase !== 'ready') {
      throw new BadRequestException('当前没有等待确认发布的图文');
    }
    this.confirmRequested = true;
    return this.run;
  }

  private update(phase: PublishDemoPhase, message: string, extra?: Partial<PublishDemoStatus>): void {
    const logs = message
      ? [...this.run.logs, { time: nowTime(), text: message }]
      : this.run.logs;
    this.run = {
      ...this.run,
      ...extra,
      phase,
      message,
      logs,
      active: !TERMINAL_PHASES.includes(phase),
      updatedAt: Date.now(),
    };
    if (message) {
      this.logger.log(`[publish-demo] ${phase}: ${message}`);
    }
  }

  private async closeOldContext(): Promise<void> {
    if (!this.context) {
      return;
    }
    const old = this.context;
    this.context = null;
    this.page = null;
    this.closingByService = true;
    try {
      await old.close();
    } catch {
      /* ignore */
    }
  }

  private async execute(dto: StartPublishDemoDto, files: string[]): Promise<void> {
    const profileDir = join(process.cwd(), 'logs', 'xhs-demo-profile');
    try {
      await closeStaleChrome(profileDir);
      this.context = await chromium.launchPersistentContext(profileDir, {
        executablePath: CHROME_PATH,
        headless: false,
        viewport: null,
        slowMo: 10,
        args: [
          '--start-maximized',
          '--no-first-run',
          '--no-default-browser-check',
          '--disable-blink-features=AutomationControlled',
          '--window-size=1440,960',
          ...(process.env.GS_USE_PROXY ? [] : ['--no-proxy-server']),
        ],
      });
      await this.context.addInitScript({ content: AI_CURSOR_INIT_SCRIPT });
      this.context.on('close', () => {
        if (!this.closingByService && this.running) {
          this.running = false;
          this.update('error', '浏览器窗口被关闭，发布流程已中断', {
            error: '浏览器窗口被关闭',
          });
        }
      });

      this.page = this.context.pages()[0] ?? (await this.context.newPage());
      const page = this.page;
      page.on('dialog', (dialog) => {
        void dialog.dismiss().catch(() => undefined);
      });

      this.update('opening', '打开小红书创作服务平台发布页…');
      await this.gotoWithRetry(page, PUBLISH_URL);
      await page.waitForTimeout(2500);
      await moveToViewportCenter(page);

      if (await this.isLoginPage(page)) {
        const qrSwitch = page.locator('.login-box-container img, .sso-login-wrapper img').first();
        if (await qrSwitch.count().catch(() => 0)) {
          await qrSwitch.click({ timeout: 3000 }).catch(() => undefined);
          await page.waitForTimeout(800);
        }
        await this.setAiCursor(page, false);
        this.update(
          'waiting_login',
          '需要登录：请在弹出的 Chrome 窗口中用小红书 App 扫码（登录框右上角可切换短信登录），登录后流程会自动继续',
        );
        const deadline = Date.now() + 5 * 60 * 1000;
        while (Date.now() < deadline) {
          await page.waitForTimeout(2000);
          if (!(await this.isLoginPage(page))) {
            break;
          }
        }
        if (await this.isLoginPage(page)) {
          throw new Error('等待登录超时（5 分钟），请在窗口中完成登录后重试');
        }
        this.update('opening', '登录成功，进入图文发布页…');
        await this.gotoWithRetry(page, PUBLISH_URL);
        await page.waitForTimeout(2500);
      }

      await moveToViewportCenter(page, -40, -30);
      const uploadTabPoint = await page.evaluate(() => {
        const tabs = Array.from(document.querySelectorAll('.creator-tab'));
        const tab = tabs.find(
          (item) =>
            ((item as HTMLElement).innerText || '').includes('上传图文') &&
            item.getBoundingClientRect().left > 0,
        );
        if (!tab) return null;
        const rect = tab.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      });
      if (uploadTabPoint) {
        await humanClickAt(page, uploadTabPoint.x, uploadTabPoint.y);
      } else {
        await page.evaluate(
          "(() => { const tabs = Array.from(document.querySelectorAll('.creator-tab')); const tab = tabs.find((item) => (item.innerText || '').includes('上传图文') && item.getBoundingClientRect().left > 0); if (tab) tab.click(); })()",
        );
      }
      await page.waitForTimeout(1800);

      this.update('uploading', `上传图文素材（${files.length} 张图片）…`);
      const fileInput = page.locator('input[type="file"][accept*="jpg"]').first();
      await fileInput.waitFor({ state: 'attached', timeout: 30000 });
      await moveToViewportCenter(page, 20, -70);
      await page.waitForTimeout(250);
      await fileInput.setInputFiles(files);
      await page.waitForTimeout(5000);

      const knowButton = page.getByText('我知道了', { exact: true }).first();
      if (
        (await knowButton.count().catch(() => 0)) > 0 &&
        (await knowButton.isVisible().catch(() => false))
      ) {
        await humanClick(page, knowButton).catch(() => undefined);
        await page.waitForTimeout(600);
      }

      const titleInput = page.locator('input[placeholder*="标题"]').first();
      try {
        await titleInput.waitFor({ state: 'visible', timeout: 30000 });
      } catch {
        throw new Error('未找到标题输入框：可能图片上传未完成或页面结构已变化');
      }

      this.update('filling', '填写标题与正文…');
      const title = Array.from(dto.title.trim()).slice(0, 20).join('');
      await humanClick(page, titleInput);
      await page
        .keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
        .catch(() => undefined);
      await page.waitForTimeout(150);
      await page.keyboard.type(title, { delay: randomBetween(25, 45) });
      await page.waitForTimeout(600);

      const editor = page
        .locator('.tiptap, #post-textarea, .ql-editor, [contenteditable="true"]')
        .first();
      try {
        await editor.waitFor({ state: 'visible', timeout: 15000 });
      } catch {
        throw new Error('未找到正文输入框：页面结构可能已变化');
      }
      await humanClick(page, editor);
      await scrollPageToBottom(page);
      await page.waitForTimeout(200);
      const keepBottom = setInterval(() => {
        void scrollPageToBottom(page);
      }, 700);
      try {
        await page.keyboard.type(dto.body.trim(), { delay: 5 });
      } finally {
        clearInterval(keepBottom);
      }
      await page.waitForTimeout(250);
      await scrollPageToBottom(page);
      await page.waitForTimeout(250);

      // 话题需要逐个输入，等推荐列表出现后按空格确认，才能转成正式的话题标签
      for (const rawTag of dto.tags) {
        const tag = rawTag.trim();
        if (!tag) {
          continue;
        }
        const normalized = tag.startsWith('#') ? tag : `#${tag}`;
        await scrollPageToBottom(page);
        await page.waitForTimeout(180);
        await page.keyboard.type(` ${normalized}`, { delay: 12 });
        await page.waitForTimeout(600);
        await scrollPageToBottom(page);
        await page.waitForTimeout(180);
        await this.moveToTopicSuggestion(page, normalized);
        await page.waitForTimeout(180);
        await page.keyboard.press('Space');
        await page.waitForTimeout(300);
        await scrollPageToBottom(page);
        await page.waitForTimeout(150);
      }
      await page.keyboard.press('Escape').catch(() => undefined);
      await page.waitForTimeout(1200);

      if (dto.autoPublish) {
        await page.waitForTimeout(1200);
        this.update('publishing', '图文已填好，自动点击「发布」按钮…');
        await this.clickPublish(page);
        await this.setAiCursor(page, false);
        const publishDeadline = Date.now() + 60000;
        while (Date.now() < publishDeadline) {
          if (await this.isPublished(page)) {
            break;
          }
          await page.waitForTimeout(1500);
        }
        if (!(await this.isPublished(page))) {
          throw new Error('点击发布后未检测到发布成功，请查看 Chrome 窗口中的提示');
        }
      } else {
        this.update(
          'ready',
          '图文已填好，等待确认发布：可在后台点「确认发布」，或直接在打开的 Chrome 窗口里点「发布」',
        );

        let clickedByService = false;
        const readyDeadline = Date.now() + 5 * 60 * 1000;
        while (Date.now() < readyDeadline) {
          if (await this.isPublished(page)) {
            break;
          }
          if (this.confirmRequested) {
            this.update('publishing', '点击「发布」按钮，提交图文…');
            await this.clickPublish(page);
            await this.setAiCursor(page, false);
            clickedByService = true;
            break;
          }
          await page.waitForTimeout(2000);
        }

        if (clickedByService) {
          const publishDeadline = Date.now() + 60000;
          while (Date.now() < publishDeadline) {
            if (await this.isPublished(page)) {
              break;
            }
            await page.waitForTimeout(1500);
          }
          if (!(await this.isPublished(page))) {
            throw new Error('点击发布后未检测到发布成功，请查看 Chrome 窗口中的提示');
          }
        } else if (!(await this.isPublished(page))) {
          throw new Error('等待确认发布超时（5 分钟）');
        }
      }

      await this.setAiCursor(page, false);
      this.update('done', '发布成功，图文已发布到小红书 🎉');
      this.running = false;
    } catch (error) {
      if (this.page) {
        await this.setAiCursor(this.page, false);
      }
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`[publish-demo] 失败: ${message}`);
      this.running = false;
      this.update('error', `发布失败：${message}`, { error: message });
    }
  }

  private async isLoginPage(page: Page): Promise<boolean> {
    try {
      if (page.url().includes('/login')) {
        return true;
      }
      const hasPhoneInput = await page.locator('input[placeholder*="手机号"]').count();
      return hasPhoneInput > 0;
    } catch {
      return false;
    }
  }

  private async isPublished(page: Page): Promise<boolean> {
    try {
      const url = page.url();
      if (url.includes('/login')) {
        return false;
      }
      if (url.includes('success') || url.includes('note-manager')) {
        return true;
      }
      const text = await page.evaluate(() => document.body.innerText || '');
      return /发布成功|笔记发布成功|发布完成/.test(text);
    } catch {
      return false;
    }
  }

  private async setAiCursor(page: Page, active: boolean): Promise<void> {
    try {
      await page.evaluate((flag: boolean) => {
        const api = (
          window as unknown as { __gsAiCursor?: { setActive: (value: boolean) => void } }
        ).__gsAiCursor;
        if (api) api.setActive(flag);
      }, active);
    } catch {
      /* ignore */
    }
  }

  private async gotoWithRetry(page: Page, url: string): Promise<void> {
    let lastError: unknown = null;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        return;
      } catch (error) {
        lastError = error;
        this.logger.warn(`[publish-demo] 打开页面失败（第 ${attempt}/3 次）`);
        if (attempt < 3) {
          this.update('opening', `页面打开失败，正在重试（${attempt}/3）…`);
          await page.waitForTimeout(1200 * attempt).catch(() => undefined);
          await page.goto('about:blank', { timeout: 10000 }).catch(() => undefined);
          await page.waitForTimeout(400).catch(() => undefined);
        }
      }
    }
    const reason = lastError instanceof Error ? lastError.message : String(lastError ?? '');
    throw new Error(`无法打开小红书发布页，请检查本机网络或代理后重试：${reason}`);
  }

  private async moveToTopicSuggestion(page: Page, tag: string): Promise<boolean> {
    const keyword = String(tag || '').replace(/^#/, '').trim();
    if (!keyword) return false;
    try {
      const point = await page.evaluate((kw: string) => {
        const readText = (el: Element) => (el.textContent || '').replace(/\s+/g, ' ').trim();
        const norm = (value: string) => String(value || '').replace(/\s+/g, '').toLowerCase();
        const normKw = norm(kw);
        const matchesKeyword = (el: Element) => {
          const text = readText(el);
          if (!text.startsWith('#')) return false;
          const name = text.replace(/^#+/, '').split(/\s+/)[0];
          return norm(name).startsWith(normKw);
        };
        let targetEl: Element | null = null;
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
            if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
              return false;
            }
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
                if (active && active.getBoundingClientRect) {
                  caretRect = active.getBoundingClientRect();
                }
              }
              if (caretRect && caretRect.width + caretRect.height > 0) {
                return { x: caretRect.left + 2, y: caretRect.top + caretRect.height / 2 };
              }
            }
          } catch {
            /* ignore */
          }
          return null;
        }
        let rect = targetEl.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight) {
          try {
            targetEl.scrollIntoView({
              block: 'center',
              inline: 'nearest',
              behavior: 'instant' as ScrollBehavior,
            });
          } catch {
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
      await humanMove(page, point.x, point.y);
      await page.waitForTimeout(120);
      return true;
    } catch {
      return false;
    }
  }

  private async clickPublish(page: Page): Promise<void> {
    // 发布按钮位于 closed shadow DOM 的 <xhs-publish-btn> 组件内，只能按组件区域坐标点击
    const host = page.locator('xhs-publish-btn').first();
    await host.waitFor({ state: 'attached', timeout: 15000 });
    await host.scrollIntoViewIfNeeded().catch(() => undefined);
    const box = await host.boundingBox();
    if (!box) {
      throw new Error('未找到发布按钮区域（可能页面结构已变化）');
    }
    const x = box.x + box.width * 0.6;
    const y = box.y + box.height * 0.45;
    await humanMove(page, x, y);
    await page.waitForTimeout(250);
    await page.mouse.down();
    await page.waitForTimeout(randomBetween(55, 110));
    await page.mouse.up();
    await page.waitForTimeout(250);
  }
}
