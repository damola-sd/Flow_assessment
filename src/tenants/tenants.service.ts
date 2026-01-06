import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { tenants } from '../database/schema';
import { z } from 'zod';

const createTenantSchema = z.object({
  name: z.string().min(1),
});

@Injectable()
export class TenantsService {
  constructor(@Inject('DRIZZLE_DB') private db: any) {}

  async findAll() {
    return this.db.select().from(tenants);
  }

  async create(input: z.infer<typeof createTenantSchema>) {
    const validated = createTenantSchema.parse(input);
    const [tenant] = await this.db.insert(tenants).values(validated).returning();
    return tenant;
  }

  async findById(id: string) {
    const [tenant] = await this.db.select().from(tenants).where(eq(tenants.id, id));
    if (!tenant) {
      throw new NotFoundException(`Tenant with id ${id} not found`);
    }
    return tenant;
  }
}

