import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class EmailRequestDto {
	@ApiProperty({
		description: 'The email of the user',
		example: 'test@example.com',
	})
	@IsEmail()
	email: string;
}
