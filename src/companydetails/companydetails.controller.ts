import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CompanydetailsService } from './companydetails.service';
import { Prisma } from '@prisma/client';
import { FirebaseAuthGuard } from '../Guards/firebase-auth.guard';
import { Roles } from 'src/decorators/roles.decorator';
import { RolesGuard } from 'src/Guards/roles.guard';

@Controller({ path: 'companydetails', version: '1' })
@UseGuards(FirebaseAuthGuard)
@UseGuards(RolesGuard)
export class CompanydetailsController {
  constructor(private readonly companydetailsService: CompanydetailsService) {}

  @Post()
  @Roles(['A'])
  create(@Body() createCompanydetailDto: Prisma.CompanyDetailsCreateInput) {
    return this.companydetailsService.create(createCompanydetailDto);
  }

  @Get()
  findAll() {
    return this.companydetailsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.companydetailsService.findOne(id);
  }
}
