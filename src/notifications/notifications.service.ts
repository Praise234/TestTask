import { BadRequestException, Injectable } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { AuthenticatedUser } from 'src/accounts/types/authenticated-user.type';

@Injectable()
export class NotificationsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async findAll(userData: AuthenticatedUser) {
    const { id } = await this.databaseService.accounts.findFirst({
      where: { email: userData.email },
    });
    try {
      const notifications = await this.databaseService.notifications.findMany({
        where: { recepientId: id },
      });

      return {
        statusCode: 200,
        notifications,
        message:
          notifications.length > 0
            ? 'Notificatons fetched successfully'
            : 'No Notifications for now',
      };
    } catch (error) {
      throw new BadRequestException('An error occurred', error.message);
    }
  }
}
