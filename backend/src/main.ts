import compression from '@fastify/compress';
import fastifyCookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
	const app = await NestFactory.create<NestFastifyApplication>(
		AppModule,
		new FastifyAdapter({
			trustProxy: true,
			bodyLimit: 1024 * 1024 * 10,
		}),
	);
	const configService = app.get(ConfigService);
	const isProduction = configService.get('NODE_ENV') === 'production';

	await app.register(compression, {
		encodings: ['br', 'gzip'],
	});

	await app.register(helmet, {
		contentSecurityPolicy: isProduction
			? {
					directives: {
						defaultSrc: [`'self'`],
						styleSrc: [`'self'`, `'unsafe-inline'`],
						imgSrc: [`'self'`, 'data:', 'validator.swagger.io'],
						scriptSrc: [`'self'`, `https: 'unsafe-inline'`],
					},
				}
			: false,
	});

	app.enableCors({
		origin: isProduction ? configService.get<string>('CORS_ORIGIN') : '*',
		methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
		credentials: true,
	});

	app.setGlobalPrefix('api');

	app.enableVersioning({
		type: VersioningType.URI,
		defaultVersion: '1',
	});

	app.enableShutdownHooks();

	app.useGlobalPipes(
		new ValidationPipe({
			whitelist: true,
			transform: true,
			forbidNonWhitelisted: true,
			transformOptions: {
				enableImplicitConversion: true,
			},
			stopAtFirstError: true,
		}),
	);

	app.useGlobalFilters(new AllExceptionsFilter());

	if (!isProduction) {
		const docs = new DocumentBuilder()
			.setTitle('Aegis Uptime')
			.setDescription('API for Aegis Uptime')
			.setVersion('1.0')
			.addBearerAuth()
			.build();

		const document = SwaggerModule.createDocument(app, docs);
		SwaggerModule.setup('api/docs', app, document);
	}

	await app.register(fastifyCookie, {
		secret: configService.get<string>('COOKIE_SECRET'),
	});

	const server = app.getHttpServer();
	server.setTimeout(30000);

	const port = configService.get('PORT') || 3000;

	await app.listen(port, '0.0.0.0');
}
bootstrap().catch((error) => {
	console.error(error);
	process.exit(1);
});
