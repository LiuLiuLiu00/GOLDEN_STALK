import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { existsSync } from 'fs';
import { join, resolve } from 'path';
import { chromium, type BrowserContext, type Page } from 'playwright-core';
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
      this.context = await chromium.launchPersistentContext(profileDir, {
        executablePath: CHROME_PATH,
        headless: false,
        viewport: null,
        slowMo: 120,
        args: [
          '--start-maximized',
          '--no-first-run',
          '--no-default-browser-check',
          '--disable-blink-features=AutomationControlled',
          '--window-size=1440,960',
        ],
      });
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
      await page.goto(PUBLISH_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(2500);

      if (await this.isLoginPage(page)) {
        const qrSwitch = page.locator('.login-box-container img, .sso-login-wrapper img').first();
        if (await qrSwitch.count().catch(() => 0)) {
          await qrSwitch.click({ timeout: 3000 }).catch(() => undefined);
          await page.waitForTimeout(800);
        }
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
        await page.goto(PUBLISH_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(2500);
      }

      await page.evaluate(
        "(() => { const tabs = Array.from(document.querySelectorAll('.creator-tab')); const tab = tabs.find((item) => (item.innerText || '').includes('上传图文') && item.getBoundingClientRect().left > 0); if (tab) tab.click(); })()",
      );
      await page.waitForTimeout(2000);

      this.update('uploading', `上传图文素材（${files.length} 张图片）…`);
      const fileInput = page.locator('input[type="file"][accept*="jpg"]').first();
      await fileInput.waitFor({ state: 'attached', timeout: 30000 });
      await fileInput.setInputFiles(files);
      await page.waitForTimeout(5000);

      const knowButton = page.getByText('我知道了', { exact: true }).first();
      if (
        (await knowButton.count().catch(() => 0)) > 0 &&
        (await knowButton.isVisible().catch(() => false))
      ) {
        await knowButton.click({ timeout: 3000 }).catch(() => undefined);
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
      await titleInput.click();
      await titleInput.fill(title);
      await page.waitForTimeout(600);

      const editor = page
        .locator('.tiptap, #post-textarea, .ql-editor, [contenteditable="true"]')
        .first();
      try {
        await editor.waitFor({ state: 'visible', timeout: 15000 });
      } catch {
        throw new Error('未找到正文输入框：页面结构可能已变化');
      }
      await editor.click();
      await page.keyboard.type(dto.body.trim(), { delay: 8 });
      await page.waitForTimeout(600);

      // 话题需要逐个输入，等推荐列表出现后按空格确认，才能转成正式的话题标签
      for (const rawTag of dto.tags) {
        const tag = rawTag.trim();
        if (!tag) {
          continue;
        }
        const normalized = tag.startsWith('#') ? tag : `#${tag}`;
        await page.keyboard.type(` ${normalized}`, { delay: 20 });
        await page.waitForTimeout(700);
        await page.keyboard.press('Space');
        await page.waitForTimeout(400);
      }
      await page.keyboard.press('Escape').catch(() => undefined);
      await page.waitForTimeout(1200);

      if (dto.autoPublish) {
        await page.waitForTimeout(1200);
        this.update('publishing', '图文已填好，自动点击「发布」按钮…');
        await this.clickPublish(page);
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

      this.update('done', '发布成功，图文已发布到小红书 🎉');
      this.running = false;
    } catch (error) {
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

  private async clickPublish(page: Page): Promise<void> {
    // 发布按钮位于 closed shadow DOM 的 <xhs-publish-btn> 组件内，只能按组件区域坐标点击
    const host = page.locator('xhs-publish-btn').first();
    await host.waitFor({ state: 'attached', timeout: 15000 });
    const box = await host.boundingBox();
    if (!box) {
      throw new Error('未找到发布按钮区域（可能页面结构已变化）');
    }
    await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.45);
  }
}
