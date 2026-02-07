import { Global, Inject, Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { sql } from 'drizzle-orm';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { DB_MAIN, DB_UPTIME } from './database.constants';
import * as mainSchema from './schemas/main';
import * as uptimeSchema from './schemas/uptime';

@Global()
@Module({
	imports: [ConfigModule],
	providers: [
		{
			provide: DB_MAIN,
			inject: [ConfigService],
			useFactory: async (configService: ConfigService) => {
				const pool = new Pool({
					connectionString: configService.get('POSTGRES_URL'),
					ssl: false,
				});
				return drizzle(pool, { schema: mainSchema }) as NodePgDatabase<typeof mainSchema>;
			},
		},
		{
			provide: DB_UPTIME,
			inject: [ConfigService],
			useFactory: async (configService: ConfigService) => {
				const pool = new Pool({
					connectionString: configService.get('TIMESCALEDB_URL'),
					ssl: false,
				});
				return drizzle(pool, { schema: uptimeSchema }) as NodePgDatabase<typeof uptimeSchema>;
			},
		},
	],
	exports: [DB_MAIN, DB_UPTIME],
})
export class DatabaseModule implements OnModuleInit {
	private readonly logger = new Logger('DatabaseModule');

	constructor(
		@Inject(DB_MAIN) private readonly dbMain: NodePgDatabase<typeof mainSchema>,
		@Inject(DB_UPTIME) private readonly dbUptime: NodePgDatabase<typeof uptimeSchema>,
	) {}

	async onModuleInit() {
		try {
			await this.dbMain.execute(sql`SELECT 1`);
			this.logger.log('Main database connected successfully');
			await this.dbUptime.execute(sql`SELECT 1`);
			this.logger.log('Uptime database connected successfully');
		} catch (error) {
			this.logger.error('Error connecting to database', error);
			this.logger.error(error);
			process.exit(1);
		}
	}
}
