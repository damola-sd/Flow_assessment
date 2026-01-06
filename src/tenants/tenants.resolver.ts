import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { TenantsService } from './tenants.service';
import { z } from 'zod';

const createTenantSchema = z.object({
  name: z.string().min(1),
});

@Resolver('Query')
@Resolver('Mutation')
export class TenantsResolver {
  constructor(private readonly tenantsService: TenantsService) {}

  @Query('tenants')
  async getTenants() {
    return this.tenantsService.findAll();
  }

  @Mutation('createTenant')
  async createTenant(@Args('input') input: any) {
    const validated = createTenantSchema.parse(input);
    return this.tenantsService.create(validated);
  }
}

