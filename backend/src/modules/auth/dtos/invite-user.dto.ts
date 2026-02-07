import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class InviteUserDto {
	@ApiProperty({ description: 'Email to send invitation to', example: 'user@example.com' })
	@IsString()
	@IsNotEmpty()
	@IsEmail()
	email: string;

	@ApiProperty({ description: 'Display name (optional)', example: 'John Doe', required: false })
	@IsString()
	@IsOptional()
	name?: string;
}
