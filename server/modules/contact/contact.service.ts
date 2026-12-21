import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { and, count, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { contactMessage } from '@server/database/schema';
import {
  MESSAGE_STATUSES,
  isContactTopic,
  isMessageStatus,
  type AdminMessageListResponse,
  type ContactMessage,
  type ContactMessageResponse,
  type MessageStatus,
} from '@shared/api.interface';
import type {
  AdminMessagesQueryDto,
  CreateContactMessageDto,
  UpdateContactMessageDto,
} from './contact.dto';

type AdminTx = Parameters<Parameters<PostgresJsDatabase['transaction']>[0]>[0];
type ContactRow = typeof contactMessage.$inferSelect;

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_MESSAGES = 6;

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toIsoOptional(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return toIso(value);
}

function mapMessage(row: ContactRow): ContactMessage {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    topic: isContactTopic(row.topic) ? row.topic : 'general',
    message: row.message,
    status: isMessageStatus(row.status) ? row.status : 'new',
    adminNote: row.adminNote ?? null,
    visitorId: row.visitorId ?? null,
    pagePath: row.pagePath ?? null,
    isDemo: row.isDemo,
    repliedAt: toIsoOptional(row.repliedAt),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  };
}

@Injectable()
export class ContactService {
  private readonly recentRequests = new Map<string, number[]>();

  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  private async withAdminContext<T>(fn: (tx: AdminTx) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.store_admin', 'true', true)`);
      return fn(tx);
    });
  }

  private assertRateLimit(req: Request): void {
    const forwarded = req.headers['x-forwarded-for'];
    const forwardedText = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    const ip = (typeof forwardedText === 'string' && forwardedText.split(',')[0]?.trim()) || req.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - RATE_LIMIT_WINDOW_MS;
    if (this.recentRequests.size > 2000) {
      for (const [key, timestamps] of this.recentRequests) {
        const active = timestamps.filter((item) => item > cutoff);
        if (active.length === 0) this.recentRequests.delete(key);
        else this.recentRequests.set(key, active);
      }
    }
    const history = (this.recentRequests.get(ip) ?? []).filter((item) => item > cutoff);
    if (history.length >= RATE_LIMIT_MAX_MESSAGES) {
      throw new HttpException(
        'Too many messages sent. Please try again in a few minutes or email us directly.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    history.push(now);
    this.recentRequests.set(ip, history);
  }

  async submitMessage(
    dto: CreateContactMessageDto,
    req: Request,
  ): Promise<ContactMessageResponse> {
    this.assertRateLimit(req);
    await this.db.insert(contactMessage).values({
      name: dto.name.trim(),
      email: dto.email.trim().toLowerCase(),
      topic: dto.topic,
      message: dto.message.trim(),
      status: 'new',
      visitorId: dto.visitorId?.trim() || null,
      pagePath: dto.pagePath?.trim() || null,
      isDemo: false,
    });
    return { success: true };
  }

  async listMessages(query: AdminMessagesQueryDto): Promise<AdminMessageListResponse> {
    return this.withAdminContext(async (tx) => {
      const conditions: SQL[] = [];
      if (query.status) conditions.push(eq(contactMessage.status, query.status));
      if (query.q) {
        const pattern = `%${query.q}%`;
        const search = or(
          ilike(contactMessage.name, pattern),
          ilike(contactMessage.email, pattern),
          ilike(contactMessage.message, pattern),
          ilike(contactMessage.adminNote, pattern),
        );
        if (search) conditions.push(search);
      }
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 10;

      const rows = await tx
        .select()
        .from(contactMessage)
        .where(whereClause)
        .orderBy(desc(contactMessage.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize);
      const [totalRow] = await tx
        .select({ total: count() })
        .from(contactMessage)
        .where(whereClause);
      const countRows = await tx
        .select({ status: contactMessage.status, total: count() })
        .from(contactMessage)
        .groupBy(contactMessage.status);

      const counts: Record<MessageStatus | 'all', number> = {
        all: 0,
        new: 0,
        read: 0,
        replied: 0,
        archived: 0,
      };
      for (const status of MESSAGE_STATUSES) counts[status] = 0;
      for (const row of countRows) {
        const total = Number(row.total ?? 0);
        counts.all += total;
        if (isMessageStatus(row.status)) counts[row.status] = total;
      }

      return {
        items: rows.map(mapMessage),
        total: Number(totalRow?.total ?? 0),
        counts,
      };
    });
  }

  async updateMessage(id: string, dto: UpdateContactMessageDto): Promise<ContactMessage> {
    const patch: Partial<typeof contactMessage.$inferInsert> = {};
    if (dto.status !== undefined) {
      patch.status = dto.status;
      if (dto.status === 'replied') patch.repliedAt = new Date();
    }
    if (dto.adminNote !== undefined) {
      patch.adminNote = dto.adminNote.trim() || null;
    }
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有可更新的字段');
    }
    patch.updatedAt = new Date();

    return this.withAdminContext(async (tx) => {
      const [updated] = await tx
        .update(contactMessage)
        .set(patch)
        .where(eq(contactMessage.id, id))
        .returning();
      if (!updated) throw new NotFoundException('留言不存在');
      return mapMessage(updated);
    });
  }

  async deleteMessage(id: string): Promise<{ success: boolean }> {
    return this.withAdminContext(async (tx) => {
      const deleted = await tx
        .delete(contactMessage)
        .where(eq(contactMessage.id, id))
        .returning({ id: contactMessage.id });
      if (deleted.length === 0) throw new NotFoundException('留言不存在');
      return { success: true };
    });
  }
}
