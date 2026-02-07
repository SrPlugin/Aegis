import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import type { UserRole } from 'src/common/enums/user-roles.enum';
import { JwtAuthGuard } from '../guards/jwt.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ROLES_KEY } from './roles.decorator';

export function Auth(...roles: UserRole[]) {
	return applyDecorators(SetMetadata(ROLES_KEY, roles), UseGuards(JwtAuthGuard, RolesGuard));
}
