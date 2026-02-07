import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailsService {
	private transporter: nodemailer.Transporter;
	private readonly logger = new Logger(EmailsService.name);

	constructor(private readonly configService: ConfigService) {
		this.transporter = nodemailer.createTransport({
			host: this.configService.get<string>('MAIL_HOST'),
			port: this.configService.get<number>('MAIL_PORT'),
			secure: this.configService.get<boolean>('MAIL_SECURE', false),
			auth: {
				user: this.configService.get<string>('MAIL_USER'),
				pass: this.configService.get<string>('MAIL_PASS'),
			},
			family: 4,
			tls: {
				rejectUnauthorized: false,
			},
		} as any);
	}

	/**
	 * Send a verification code to an email
	 * @param email - The email address to send the verification code to
	 * @param code - The verification code to send
	 */
	async sendVerificationCode(email: string, code: string) {
		try {
			await this.transporter.sendMail({
				from: `"Aegis Uptime" <${this.configService.get('MAIL_FROM')}>`,
				to: email,
				subject: 'Verification Code - Aegis Uptime',
				html: `
<div style="background-color: #0b1120; color: #f8fafc; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; border-radius: 8px; max-width: 500px; margin: auto; border: 1px solid #1e293b;">
    <div style="text-align: center; margin-bottom: 30px;">
        <h2 style="color: #00f0ff; margin: 0; font-size: 24px; letter-spacing: 2px; font-weight: 800;">AEGIS</h2>
        <p style="color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Network Operations Center</p>
    </div>
    
    <div style="background-color: #161e2e; padding: 30px; border-radius: 12px; text-align: center; border: 1px solid #00f0ff33;">
        <h1 style="margin-top: 0; font-size: 22px; color: #ffffff;">Verify your identity</h1>
        <p style="color: #94a3b8; line-height: 1.6; font-size: 15px;">Please use the following security code to verify your email address. This code is valid for 15 minutes.</p>
        
        <div style="background-color: #0b1120; color: #00f0ff; font-size: 36px; font-family: 'Courier New', Courier, monospace; font-weight: bold; letter-spacing: 8px; padding: 20px; margin: 25px 0; border-radius: 8px; border: 1px dashed #00f0ff;">
            ${code}
        </div>
    </div>
    
    <div style="text-align: center; margin-top: 30px; font-size: 11px; color: #475569;">
        Aegis © ${new Date().getFullYear()} - All rights reserved
    </div>
</div>
                `,
			});
		} catch (error) {
			this.logger.error(`Error sending verification code to ${email}`, error);
			throw new InternalServerErrorException('Failed to send verification email');
		}
	}

	/**
	 * Send a password reset code to an email
	 * @param email - The email address to send the password reset code to
	 * @param code - The password reset code to send
	 */
	async sendPasswordResetCode(email: string, code: string) {
		try {
			await this.transporter.sendMail({
				from: `"Aegis Uptime" <${this.configService.get('MAIL_FROM')}>`,
				to: email,
				subject: 'Password Reset Code - Aegis Uptime',
				html: `
<div style="background-color: #0b1120; color: #f8fafc; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; border-radius: 8px; max-width: 500px; margin: auto; border: 1px solid #1e293b;">
    <div style="text-align: center; margin-bottom: 30px;">
        <h2 style="color: #8b5cf6; margin: 0; font-size: 24px; letter-spacing: 2px; font-weight: 800;">AEGIS</h2>
        <p style="color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Security Protocol</p>
    </div>
    
    <div style="background-color: #161e2e; padding: 30px; border-radius: 12px; text-align: center; border: 1px solid #8b5cf633;">
        <h1 style="margin-top: 0; font-size: 22px; color: #ffffff;">Reset your password</h1>
        <p style="color: #94a3b8; line-height: 1.6; font-size: 15px;">We received a request to reset your password. Use the code below to proceed. This code is valid for 15 minutes.</p>
        
        <div style="background-color: #0b1120; color: #8b5cf6; font-size: 36px; font-family: 'Courier New', Courier, monospace; font-weight: bold; letter-spacing: 8px; padding: 20px; margin: 25px 0; border-radius: 8px; border: 1px dashed #8b5cf6;">
            ${code}
        </div>
    </div>
    
    <div style="text-align: center; margin-top: 30px; font-size: 11px; color: #475569;">
        Aegis © ${new Date().getFullYear()} - All rights reserved
    </div>
</div>
                `,
			});
		} catch (error) {
			this.logger.error(`Error sending password reset code to ${email}`, error);
			throw new InternalServerErrorException('Failed to send password reset email');
		}
	}

	/**
	 * Send welcome credentials to an invited user (email + temporary password).
	 * @param email - The email address to send the welcome credentials to
	 * @param temporaryPassword - The temporary password to send
	 */
	async sendWelcomeCredentials(email: string, temporaryPassword: string) {
		try {
			await this.transporter.sendMail({
				from: `"Aegis Uptime" <${this.configService.get('MAIL_FROM')}>`,
				to: email,
				subject: 'Your Aegis account credentials',
				html: `
<div style="background-color: #0b1120; color: #f8fafc; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; border-radius: 8px; max-width: 500px; margin: auto; border: 1px solid #1e293b;">
    <div style="text-align: center; margin-bottom: 30px;">
        <h2 style="color: #00f0ff; margin: 0; font-size: 24px; letter-spacing: 2px; font-weight: 800;">AEGIS</h2>
        <p style="color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 1px;">Network Operations Center</p>
    </div>
    
    <div style="background-color: #161e2e; padding: 30px; border-radius: 12px; text-align: center; border: 1px solid #00f0ff33;">
        <h1 style="margin-top: 0; font-size: 22px; color: #ffffff;">Welcome to the Team</h1>
        <p style="color: #94a3b8; line-height: 1.6; font-size: 15px;">You have been invited to join the Aegis monitoring platform. Please use the temporary credentials below to sign in.</p>
        
        <div style="background-color: #0b1120; padding: 20px; border-radius: 8px; text-align: left; border: 1px solid #1e293b; margin: 20px 0;">
            <p style="margin: 0; color: #94a3b8; font-size: 12px; text-transform: uppercase;">Email Address</p>
            <p style="margin: 5px 0 15px 0; color: #ffffff; font-weight: bold; font-size: 14px;">${email}</p>
            
            <p style="margin: 0; color: #94a3b8; font-size: 12px; text-transform: uppercase;">Temporary Password</p>
            <div style="margin: 5px 0 0 0; color: #00f0ff; font-family: 'Courier New', Courier, monospace; font-size: 18px; font-weight: bold; letter-spacing: 1px; word-break: break-all;">
                ${temporaryPassword}
            </div>
        </div>
        
        <p style="font-size: 12px; color: #fbbf24; background-color: rgba(251, 191, 36, 0.1); padding: 12px; border-radius: 6px; border: 1px solid rgba(251, 191, 36, 0.2);">
            <strong>ACTION REQUIRED:</strong> You will be required to change this password immediately after your first successful login.
        </p>
    </div>
    
    <div style="text-align: center; margin-top: 30px; font-size: 11px; color: #475569;">
        Aegis © ${new Date().getFullYear()} - All rights reserved
    </div>
</div>
                `,
			});
		} catch (error) {
			this.logger.error(`Error sending welcome credentials to ${email}`, error);
			throw new InternalServerErrorException('Failed to send welcome email');
		}
	}

	/**
	 * Send a welcome email to an admin
	 * @param email - The email address to send the welcome email to
	 * @param name - The name of the admin
	 */
	async welcomeAdmin(email: string, name: string) {
		try {
			await this.transporter.sendMail({
				from: `"Aegis Uptime" <${this.configService.get('MAIL_FROM')}>`,
				to: email,
				subject: 'Welcome to Aegis Uptime',
				html: `
<div style="background-color: #0b1120; color: #f8fafc; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; border-radius: 8px; max-width: 500px; margin: auto; border: 1px solid #1e293b; text-align: center;">
    
    <div style="margin-bottom: 30px;">
        <h2 style="color: #00f0ff; margin: 0; font-size: 24px; letter-spacing: 4px; font-weight: 800;">AEGIS</h2>
    </div>
    
    <div style="background-color: #161e2e; padding: 40px; border-radius: 12px; border: 1px solid #00f0ff33;">
        <h1 style="margin: 0; font-size: 22px; color: #ffffff; font-weight: 600;">Welcome, ${name}</h1>
        <p style="color: #94a3b8; font-size: 16px; margin-top: 15px;">
            Your administrator account is now active.
        </p>
    </div>
    
    <div style="margin-top: 30px; font-size: 11px; color: #475569;">
        Aegis © ${new Date().getFullYear()} - <span style="font-weight: 600;"></span>
    </div>
</div>
                `,
			});
		} catch (error) {
			this.logger.error(`Error sending welcome admin email to ${email}`, error);
			throw new InternalServerErrorException('Failed to send welcome admin email');
		}
	}
}
