import { pgTable, text, uuid, integer, boolean, timestamp } from 'drizzle-orm/pg-core';
import { monitors } from './monitors';

export const monitorLogs = pgTable('monitor_logs', {
    id: uuid('id').primaryKey().defaultRandom(),
    monitorId: uuid('monitor_id').references(() => monitors.id, { onDelete: 'cascade' }).notNull(),
    isUp: boolean('is_up').notNull(),
    statusCode: integer('status_code'),
    responseTime: integer('response_time'),
    message: text('message'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});