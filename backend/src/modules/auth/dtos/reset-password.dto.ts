import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, IsStrongPassword, Length } from 'class-validator';

export class ResetPasswordDto {
	@ApiProperty({
		description: 'The email address to reset the password for',
		example: 'test@example.com',
	})
	@IsEmail()
	email: string;

	@ApiProperty({
		description: 'The code to reset the password with',
		example: '123456',
	})
	@IsString()
	@Length(6, 6, { message: 'Code must be 6 digits' })
	code: string;

	@ApiProperty({
		description: 'The new password to reset the password with',
		example: 'password',
	})
	@IsStrongPassword({
		minLength: 8,
		minLowercase: 1,
		minUppercase: 1,
		minNumbers: 1,
		minSymbols: 1,
	})
	newPassword: string;
}
