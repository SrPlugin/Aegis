import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailsService } from './emails.service';

@Module({
	controllers: [],
	providers: [EmailsService],
	exports: [EmailsService],
	imports: [ConfigModule],
})
export class EmailsModule {}
