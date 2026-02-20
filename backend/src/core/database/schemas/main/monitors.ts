import { pgTable, text, uuid, integer, boolean, timestamp, jsonb } from 'drizzle-orm/pg-core';
import { users } from './users';

export const monitors = pgTable('monitors', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    url: text('url').notNull(),
    method: text('method').default('GET').notNull(),
    interval: integer('interval').default(60).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    config: jsonb('config').$type<{ 
        headers?: Record<string, string>, 
        expectedStatus?: number 
    }>().default({}),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});