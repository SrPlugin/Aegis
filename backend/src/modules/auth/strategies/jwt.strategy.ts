import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { FastifyRequest } from 'fastify';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DB_MAIN } from 'src/core/database/database.constants';
import * as schema from 'src/core/database/schemas/main';
import type { JwtPayload } from '../interfaces';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
	constructor(
		@Inject(DB_MAIN) private readonly db: NodePgDatabase<typeof schema>,
		private readonly configService: ConfigService,
	) {
		super({
			jwtFromRequest: ExtractJwt.fromExtractors([
				(request: FastifyRequest) => {
					return request.cookies?.accessToken || null;
				},
				ExtractJwt.fromAuthHeaderAsBearerToken(),
			]),
			ignoreExpiration: false,
			secretOrKey: configService.get('ACCESS_TOKEN'),
		});
	}

	/**
	 * Validate a JWT payload
	 * @param payload - The JWT payload to validate
	 * @returns The validated user
	 */
	async validate(payload: JwtPayload) {
		const { id } = payload;

		const [user] = await this.db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);

		if (!user) {
			throw new UnauthorizedException('The token is not valid');
		}

		if (!user.isActive) {
			throw new UnauthorizedException('The user is not active');
		}

		const { password, refreshToken, ...userData } = user;

		return userData;
	}
}
