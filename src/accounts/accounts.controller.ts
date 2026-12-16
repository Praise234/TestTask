import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { LoginAccountDto } from './dto/login-account.dto';
import { GetUser } from 'src/decorators/user.decorator';
import { FirebaseAuthGuard } from '../Guards/firebase-auth.guard';
import { AuthenticatedUser } from './types/authenticated-user.type';

@Controller({ path: 'accounts', version: '1' })
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  create(@Body() createAccountDto: CreateAccountDto) {
    return this.accountsService.create(createAccountDto);
  }

  @Post('login')
  login(@Body() loginAccountDto: LoginAccountDto) {
    return this.accountsService.login(loginAccountDto);
  }

  @UseGuards(FirebaseAuthGuard)
  @Post('logout')
  logout(@GetUser() userData: AuthenticatedUser) {
    return this.accountsService.logout(userData);
  }
}
