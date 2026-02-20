import { Body, Controller, Post } from '@nestjs/common';
import { MonitorService } from './monitor.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Auth } from '../auth/decorators';
import { UserRole } from 'src/common/enums/user-roles.enum';
import { CreateMonitorDto } from './dtos/create-monitor.dto';

@Controller('monitor')
export class MonitorController {
  constructor(private readonly monitorService: MonitorService) {}


}
