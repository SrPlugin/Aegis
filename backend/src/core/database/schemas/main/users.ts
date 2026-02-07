import { boolean, index, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { UserRole } from 'src/common/enums/user-roles.enum';

export const roleEnum = pgEnum('user_role', [UserRole.ADMIN, UserRole.OPERATOR, UserRole.VIEWER]);

export const users = pgTable(
	'users',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		name: text('name').notNull(),
		email: text('email').notNull().unique(),
		password: text('password').notNull(),
		role: roleEnum('role').notNull().default(UserRole.VIEWER),
		isActive: boolean('is_active').notNull().default(true),
		mustChangePassword: boolean('must_change_password').notNull().default(false),
		refreshToken: text('refresh_token'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => ({
		emailIdx: index('email_idx').on(table.email),
		roleIdx: index('role_idx').on(table.role),
	}),
);

export type User = typeof users.$inferSelect;
