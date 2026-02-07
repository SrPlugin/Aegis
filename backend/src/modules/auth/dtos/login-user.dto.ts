import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginUserDto {
	@ApiProperty({
		description: 'The email address to login with',
		example: 'test@example.com',
	})
	@IsString()
	@IsNotEmpty()
	email: string;

	@ApiProperty({
		description: 'The password to login with',
		example: 'password',
	})
	@IsString()
	@IsNotEmpty()
	password: string;
}
