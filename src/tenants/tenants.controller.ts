import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { SuperAdminGuard } from '../auth/super-admin.guard';
import { z } from 'zod';

const createTenantSchema = z.object({
  name: z.string().min(1),
});

@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get()
  findAll() {
    return this.tenantsService.findAll();
  }

  @Post()
  @UseGuards(SuperAdminGuard)
  create(@Body() body: unknown) {
    const input = createTenantSchema.parse(body);
    return this.tenantsService.create(input);
  }
}

