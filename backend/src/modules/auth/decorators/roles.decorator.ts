import { SetMetadata } from '@nestjs/common';
import type { UserRole } from 'src/common/enums/user-roles.enum';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
