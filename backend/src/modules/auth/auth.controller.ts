import {
	Body,
	ClassSerializerInterceptor,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Post,
	Req,
	Res,
	UnauthorizedException,
	UseGuards,
	UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { GetUser } from 'src/common/decorators/get-user.decorator';
import { UserRole } from 'src/common/enums/user-roles.enum';
import type { User } from 'src/core/database/schemas/main';
import { AuthService } from './auth.service';
import { Auth, Roles } from './decorators';
import { ChangePasswordDto, InviteUserDto, LoginUserDto, ResetPasswordDto, SetupUserDto } from './dtos';
import { EmailRequestDto } from './dtos/email-request.dto';
import { RolesGuard } from './guards/roles.guard';

@ApiTags('Authentication')
@UseInterceptors(ClassSerializerInterceptor)
@Controller('auth')
export class AuthController {
	constructor(
		private readonly authService: AuthService,
		private readonly configService: ConfigService,
	) {}

	@Get('setup-status')
	@ApiOperation({ summary: 'Check if initial setup is required (no admin yet)' })
	@ApiResponse({ status: 200, description: 'Returns whether setup is required' })
	async getSetupStatus() {
		const setupRequired = await this.authService.isSetupRequired();
		return { setupRequired };
	}

	@Post('setup')
	@HttpCode(HttpStatus.CREATED)
	@ApiOperation({ summary: 'Create the first admin (only when no admin exists)' })
	@ApiResponse({ status: 201, description: 'Aegis initialized. Welcome, Admin.' })
	@ApiResponse({ status: 403, description: 'System already initialized' })
	@Throttle({ default: { limit: 5, ttl: 60000 } })
	async setup(@Body() setupUserDto: SetupUserDto) {
		return await this.authService.setup(setupUserDto);
	}

	@Post('login')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Login' })
	@ApiResponse({
		status: 200,
		description: 'Logged in. If mustChangePassword, client should redirect to change-password.',
	})
	@ApiResponse({ status: 401, description: 'Invalid credentials or unverified email' })
	@Throttle({ default: { limit: 5, ttl: 60000 } })
	async login(@Body() loginUserDto: LoginUserDto, @Res({ passthrough: true }) response: FastifyReply) {
		const { user, accessToken, refreshToken, mustChangePassword } = await this.authService.login(loginUserDto);
		this.setCookies(response, accessToken, refreshToken);
		return { user, mustChangePassword: mustChangePassword ?? false };
	}

	@Post('change-password')
	@Auth()
	@HttpCode(HttpStatus.OK)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Change password (required when invited until changed)' })
	@ApiResponse({ status: 200, description: 'Password updated' })
	@ApiResponse({ status: 401, description: 'Current password incorrect' })
	async changePassword(@GetUser() user: User, @Body() dto: ChangePasswordDto) {
		return await this.authService.changePassword(user.id, dto);
	}

	@Post('invite')
	@Auth()
	@UseGuards(RolesGuard)
	@Roles(UserRole.ADMIN)
	@HttpCode(HttpStatus.CREATED)
	@ApiBearerAuth()
	@ApiOperation({
		summary: 'Invite a user (admin only). They receive email + temp password and must change it on first login.',
	})
	@ApiResponse({ status: 201, description: 'Invitation sent' })
	@ApiResponse({ status: 403, description: 'Forbidden' })
	@Throttle({ default: { limit: 10, ttl: 60000 } })
	async invite(@Body() inviteUserDto: InviteUserDto) {
		return await this.authService.inviteUser(inviteUserDto);
	}

	@Post('refresh')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Refresh access token using cookies' })
	@ApiResponse({ status: 200, description: 'Token refreshed' })
	@ApiResponse({ status: 401, description: 'Invalid or missing refresh token' })
	@Throttle({ default: { limit: 3, ttl: 60000 } })
	async refreshToken(@Req() request: FastifyRequest, @Res({ passthrough: true }) response: FastifyReply) {
		const token = request.cookies['refreshToken'];
		if (!token) throw new UnauthorizedException('No refresh token found');
		const { accessToken, refreshToken: newRefreshToken } = await this.authService.refreshAccessToken(token);
		this.setCookies(response, accessToken, newRefreshToken);
		return { ok: true };
	}

	@Post('logout')
	@Auth()
	@HttpCode(HttpStatus.OK)
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Logout and clear cookies' })
	@ApiResponse({ status: 200, description: 'Logged out' })
	async logout(@GetUser() user: User, @Res({ passthrough: true }) response: FastifyReply) {
		await this.authService.logout(user.id);
		response.clearCookie('accessToken', { path: '/' });
		response.clearCookie('refreshToken', { path: '/' });
		return { message: 'Logged out successfully' };
	}

	@Post('forgot-password')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Request password reset code' })
	@ApiResponse({ status: 200, description: 'If email exists, reset code sent' })
	@Throttle({ default: { limit: 3, ttl: 60000 } })
	async forgotPassword(@Body() emailRequestDto: EmailRequestDto) {
		return await this.authService.requestPasswordReset(emailRequestDto.email);
	}

	@Post('reset-password')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Reset password using code' })
	@ApiResponse({ status: 200, description: 'Password updated' })
	@ApiResponse({ status: 400, description: 'Invalid or expired code' })
	async resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
		return await this.authService.resetPassword(resetPasswordDto);
	}

	@Post('resend-verification')
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: 'Resend verification code' })
	@ApiResponse({ status: 200, description: 'Code sent' })
	@ApiResponse({ status: 400, description: 'User already verified' })
	@Throttle({ default: { limit: 2, ttl: 60000 } })
	async resendVerification(@Body() emailRequestDto: EmailRequestDto) {
		return await this.authService.requestVerificationCode(emailRequestDto.email);
	}

	@Get('me')
	@Auth()
	@ApiBearerAuth()
	@ApiOperation({ summary: 'Get current user' })
	@ApiResponse({ status: 200, description: 'Current user data' })
	@ApiResponse({ status: 401, description: 'Unauthorized' })
	async me(@GetUser() user: User) {
		return user;
	}

	private setCookies(response: FastifyReply, accessToken: string, refreshToken: string) {
		const isProduction = this.configService.get('COOKIE_SECURE') === 'true';
		response.setCookie('accessToken', accessToken, {
			httpOnly: true,
			secure: isProduction,
			sameSite: 'lax',
			path: '/',
			maxAge: +this.configService.get('ACCESS_TOKEN_EXPIRES'),
		});
		response.setCookie('refreshToken', refreshToken, {
			httpOnly: true,
			secure: isProduction,
			sameSite: 'lax',
			path: '/',
			maxAge: +this.configService.get('REFRESH_TOKEN_EXPIRES'),
		});
	}
}
