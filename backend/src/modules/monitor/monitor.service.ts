import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB_MAIN } from 'src/core/database/database.constants';
import * as schema from 'src/core/database/schemas/main';
@Injectable()
export class MonitorService {
    constructor(
        @Inject(DB_MAIN) private readonly db: NodePgDatabase<typeof schema>,
    ) {}


    
}
