import { BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';

export const handleDbErrors = (error: any, logger: Logger): never => {
	const errorCode = error?.code || error?.cause?.code;
	const detail = error?.cause?.detail || error?.detail || error?.message || 'Unknown DB Error';

	if (errorCode === '23505') {
		throw new BadRequestException('Email is already registered');
	}

	if (errorCode === '23503') {
		throw new BadRequestException('The referenced record does not exist');
	}

	logger.error(`Unhandled DB Error: ${detail}`, error?.stack);
	throw new InternalServerErrorException('Database operational error. Check server logs.');
};
