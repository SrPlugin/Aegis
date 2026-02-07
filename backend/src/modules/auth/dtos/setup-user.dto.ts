import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, IsStrongPassword } from 'class-validator';

export class SetupUserDto {
	@ApiProperty({ description: 'Admin display name', example: 'Jane Admin' })
	@IsString()
	@IsNotEmpty()
	name: string;

	@ApiProperty({ description: 'Admin email', example: 'admin@example.com' })
	@IsString()
	@IsNotEmpty()
	@IsEmail()
	email: string;

	@ApiProperty({ description: 'Admin password' })
	@IsString()
	@IsNotEmpty()
	@IsStrongPassword({
		minLength: 8,
		minLowercase: 1,
		minUppercase: 1,
		minNumbers: 1,
		minSymbols: 1,
	})
	password: string;
}
