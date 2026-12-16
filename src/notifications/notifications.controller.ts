import { Controller, Get, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { FirebaseAuthGuard } from '../Guards/firebase-auth.guard';
import { GetUser } from 'src/decorators/user.decorator';
import { AuthenticatedUser } from 'src/accounts/types/authenticated-user.type';

@Controller({ path: 'notifications', version: '1' })
@UseGuards(FirebaseAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  findAll(@GetUser() userData: AuthenticatedUser) {
    return this.notificationsService.findAll(userData);
  }
}
