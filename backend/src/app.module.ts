import { Module, RequestMethod } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './core/database/database.module';
import { AuthModule } from './modules/auth/auth.module';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: '.env',
		}),
		ThrottlerModule.forRoot({
			throttlers: [
				{
					name: 'global',
					ttl: 60000,
					limit: 60,
				},
			],
		}),
		DatabaseModule,
		AuthModule,
	],
	controllers: [],
	providers: [],
})
export class AppModule {}
