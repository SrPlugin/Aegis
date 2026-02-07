import { randomInt } from 'node:crypto';
import {
	BadRequestException,
	ForbiddenException,
	Inject,
	Injectable,
	Logger,
	UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { and, eq, gt } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { UserRole } from 'src/common/enums/user-roles.enum';
import { handleDbErrors } from 'src/common/helpers/handle-db-errors.helper';
import { DB_MAIN } from 'src/core/database/database.constants';
import * as schema from 'src/core/database/schemas/main';
import { EmailsService } from '../emails/emails.service';
import { compare, hash } from './adapters/bcrypt.adapter';
import type { ChangePasswordDto, InviteUserDto, LoginUserDto, ResetPasswordDto, SetupUserDto } from './dtos';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

const CODE_LENGTH = 6;
const CODE_TTL_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
	private readonly logger = new Logger(AuthService.name);

	constructor(
		@Inject(DB_MAIN) private readonly db: NodePgDatabase<typeof schema>,
		private readonly jwtService: JwtService,
		private readonly configService: ConfigService,
		private readonly emailService: EmailsService,
	) {}

	/**
	 * Check if a setup is required
	 * @returns True if no admin exists yet (setup required)
	 */
	async isSetupRequired(): Promise<boolean> {
		const admins = await this.db.select().from(schema.users).where(eq(schema.users.role, UserRole.ADMIN));
		return admins.length === 0;
	}

	/**
	 * Create the first admin (only when no admin exists)
	 * @param setupUserDto - The setup user data
	 * @returns The user created
	 */
	async setup(setupUserDto: SetupUserDto) {
		const setupRequired = await this.isSetupRequired();
		if (!setupRequired) {
			throw new ForbiddenException('System already initialized. Use login.');
		}
		try {
			const [user] = await this.db
				.insert(schema.users)
				.values({
					name: setupUserDto.name,
					email: setupUserDto.email.toLowerCase(),
					password: await hash(setupUserDto.password),
					role: UserRole.ADMIN,
				})
				.returning();
			await this.emailService.welcomeAdmin(user.email, user.name);
			return {
				message: 'Aegis initialized successfully. Welcome, Admin.',
				user: this.sanitizeUser(user),
			};
		} catch (error) {
			handleDbErrors(error, this.logger);
		}
	}

	/**
	 * Admin invites a user; they receive email + temporary password and must change it on first login.
	 * @param inviteUserDto - The invite user data
	 * @returns The message sent
	 */
	async inviteUser(inviteUserDto: InviteUserDto) {
		const tempPassword = this.generateRandomPassword();
		const email = inviteUserDto.email.toLowerCase();
		const name = inviteUserDto.name?.trim() || email.split('@')[0] || 'User';
		try {
			const [user] = await this.db
				.insert(schema.users)
				.values({
					name,
					email,
					password: await hash(tempPassword),
					role: UserRole.VIEWER,
					mustChangePassword: true,
				})
				.returning();
			await this.emailService.sendWelcomeCredentials(email, tempPassword);
			return { message: `Invitation sent to ${email}` };
		} catch (error) {
			handleDbErrors(error, this.logger);
		}
	}

	/**
	 * Login a user
	 * @param loginUserDto - The login user data
	 * @returns The user and tokens
	 */
	async login(loginUserDto: LoginUserDto) {
		const { email, password } = loginUserDto;
		const user = await this.db.query.users.findFirst({
			where: eq(schema.users.email, email.toLowerCase()),
		});
		if (!user) {
			throw new UnauthorizedException('Invalid credentials');
		}
		const isValid = await compare(password, user.password);
		if (!isValid) throw new UnauthorizedException('Invalid credentials');

		const tokens = this.getJwtTokens({ id: user.id });
		await this.updateRefreshToken(user.id, tokens.refreshToken);

		return {
			user: this.sanitizeUser(user),
			mustChangePassword: user.mustChangePassword ?? false,
			...tokens,
		};
	}

	/**
	 * Change password (required when mustChangePassword is true; optional otherwise)
	 * @param userId - The user id
	 * @param changePasswordDto - The change password data
	 * @returns The message sent
	 */
	async changePassword(userId: string, changePasswordDto: ChangePasswordDto) {
		const user = await this.db.query.users.findFirst({
			where: eq(schema.users.id, userId),
		});
		if (!user) throw new UnauthorizedException('User not found');
		const valid = await compare(changePasswordDto.currentPassword, user.password);
		if (!valid) throw new UnauthorizedException('Current password is incorrect');
		const newHash = await hash(changePasswordDto.newPassword);
		await this.db
			.update(schema.users)
			.set({ password: newHash, mustChangePassword: false })
			.where(eq(schema.users.id, userId));
		return { message: 'Password updated. You can now use the app normally.' };
	}

	/**
	 * Request a password reset
	 * @param email - The email address to request the password reset for
	 * @returns The message sent
	 */
	async requestPasswordReset(email: string) {
		const user = await this.db.query.users.findFirst({
			where: eq(schema.users.email, email.toLowerCase()),
		});
		if (!user) {
			return { message: 'If that email exists, a reset code was sent.' };
		}
		const code = this.generateCode();
		const expiresAt = new Date(Date.now() + CODE_TTL_MS);
		await this.db.insert(schema.passwordResetCodes).values({
			code,
			userId: user.id,
			expiresAt,
		});
		await this.emailService.sendPasswordResetCode(user.email, code);
		return { message: 'If that email exists, a reset code was sent.' };
	}

	/**
	 * Reset a password
	 * @param resetPasswordDto - The reset password data
	 * @returns The message sent
	 */
	async resetPassword(resetPasswordDto: ResetPasswordDto) {
		const user = await this.db.query.users.findFirst({
			where: eq(schema.users.email, resetPasswordDto.email.toLowerCase()),
		});
		if (!user) throw new BadRequestException('Invalid or expired code');
		const [record] = await this.db
			.select()
			.from(schema.passwordResetCodes)
			.where(
				and(
					eq(schema.passwordResetCodes.userId, user.id),
					eq(schema.passwordResetCodes.code, resetPasswordDto.code),
					eq(schema.passwordResetCodes.isUsed, false),
					gt(schema.passwordResetCodes.expiresAt, new Date()),
				),
			)
			.limit(1);
		if (!record) throw new BadRequestException('Invalid or expired code');
		await this.db
			.update(schema.passwordResetCodes)
			.set({ isUsed: true })
			.where(eq(schema.passwordResetCodes.id, record.id));
		await this.db
			.update(schema.users)
			.set({ password: await hash(resetPasswordDto.newPassword) })
			.where(eq(schema.users.id, user.id));
		return { message: 'Password reset successfully.' };
	}

	/**
	 * Request a verification code
	 * @param email - The email address to request the verification code for
	 * @returns The message sent
	 */
	async requestVerificationCode(email: string) {
		const user = await this.db.query.users.findFirst({
			where: eq(schema.users.email, email.toLowerCase()),
		});
		if (!user) throw new BadRequestException('User not found');
		const code = this.generateCode();
		const expiresAt = new Date(Date.now() + CODE_TTL_MS);
		await this.db.insert(schema.emailsVerified).values({
			code,
			userId: user.id,
			expiresAt,
		});
		await this.emailService.sendVerificationCode(user.email, code);
		return { message: 'Verification code sent.' };
	}

	/**
	 * Verify a code
	 * @param email - The email address to verify the code for
	 * @param code - The code to verify
	 * @returns The user and tokens
	 */
	async verifyCode(email: string, code: string) {
		const user = await this.db.query.users.findFirst({
			where: eq(schema.users.email, email.toLowerCase()),
		});
		if (!user) throw new BadRequestException('Invalid or expired code');
		const [record] = await this.db
			.select()
			.from(schema.emailsVerified)
			.where(
				and(
					eq(schema.emailsVerified.userId, user.id),
					eq(schema.emailsVerified.code, code),
					eq(schema.emailsVerified.isUsed, false),
					gt(schema.emailsVerified.expiresAt, new Date()),
				),
			)
			.limit(1);
		if (!record) throw new BadRequestException('Invalid or expired code');
		await this.db.update(schema.emailsVerified).set({ isUsed: true }).where(eq(schema.emailsVerified.id, record.id));
		const tokens = this.getJwtTokens({ id: user.id });
		await this.updateRefreshToken(user.id, tokens.refreshToken);
		const updated = await this.db.query.users.findFirst({
			where: eq(schema.users.id, user.id),
		});
		return {
			user: updated ? this.sanitizeUser(updated) : this.sanitizeUser(user),
			...tokens,
			message: 'Email verified.',
		};
	}

	/**
	 * Refresh an access token
	 * @param refreshToken - The refresh token
	 * @returns The tokens
	 */
	async refreshAccessToken(refreshToken: string) {
		try {
			const payload: JwtPayload = this.jwtService.verify(refreshToken, {
				secret: this.configService.get('REFRESH_TOKEN'),
			});
			const user = await this.db.query.users.findFirst({
				where: eq(schema.users.id, payload.id),
			});
			if (!user?.refreshToken || !(await compare(refreshToken, user.refreshToken))) {
				throw new UnauthorizedException();
			}
			const tokens = this.getJwtTokens({ id: user.id });
			await this.updateRefreshToken(user.id, tokens.refreshToken);
			return tokens;
		} catch {
			throw new UnauthorizedException('Invalid token');
		}
	}

	/**
	 * Logout a user
	 * @param userId - The user id
	 * @returns The message sent
	 */
	async logout(userId: string) {
		await this.db.update(schema.users).set({ refreshToken: null }).where(eq(schema.users.id, userId));
		return { message: 'Logged out' };
	}

	/**
	 * Update the refresh token
	 * @param userId - The user id
	 * @param token - The refresh token
	 */
	private async updateRefreshToken(userId: string, token: string) {
		const hashed = await hash(token);
		await this.db.update(schema.users).set({ refreshToken: hashed }).where(eq(schema.users.id, userId));
	}

	/**
	 * Get JWT tokens
	 * @param payload - The payload to sign the tokens with
	 * @returns The tokens
	 */
	private getJwtTokens(payload: JwtPayload) {
		return {
			accessToken: this.jwtService.sign(payload, {
				secret: this.configService.get('ACCESS_TOKEN'),
				expiresIn: this.configService.get('ACCESS_TOKEN_EXPIRES'),
			}),
			refreshToken: this.jwtService.sign(payload, {
				secret: this.configService.get('REFRESH_TOKEN'),
				expiresIn: this.configService.get('REFRESH_TOKEN_EXPIRES'),
			}),
		};
	}

	/**
	 * Sanitize a user
	 * @param user - The user to sanitize
	 * @returns The sanitized user
	 */
	private sanitizeUser(user: typeof schema.users.$inferSelect) {
		const { password, refreshToken, ...rest } = user;
		return rest;
	}

	/**
	 * Generate a code
	 * @returns The code
	 */
	private generateCode(): string {
		const n = randomInt(0, 10 ** CODE_LENGTH);
		return n.toString().padStart(CODE_LENGTH, '0');
	}

	/**
	 * Generate a random password
	 * @returns The random password
	 */
	private generateRandomPassword(): string {
		const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
		let out = '';
		for (let i = 0; i < 16; i++) {
			out += chars[randomInt(0, chars.length)];
		}
		return out;
	}
}
