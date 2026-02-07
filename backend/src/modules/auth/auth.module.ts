import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { DatabaseModule } from 'src/core/database/database.module';
import { EmailsModule } from '../emails/emails.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RolesGuard } from './guards/roles.guard';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
	controllers: [AuthController],
	providers: [AuthService, JwtStrategy, RolesGuard],
	imports: [
		EmailsModule,
		DatabaseModule,
		PassportModule.register({ defaultStrategy: 'jwt' }),

		JwtModule.registerAsync({
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: async (configService: ConfigService) => ({
				secret: configService.get('ACCESS_TOKEN'),
				signOptions: { expiresIn: configService.get('ACCESS_TOKEN_EXPIRES') },
			}),
		}),
	],
	exports: [AuthService],
})
export class AuthModule {}
