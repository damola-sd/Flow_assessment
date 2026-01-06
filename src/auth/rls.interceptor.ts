import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { ConfigService } from '@nestjs/config';
import * as schema from '../database/schema';

@Injectable()
export class RlsInterceptor implements NestInterceptor {
  constructor(private configService: ConfigService) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest<Request>();

    // Skip RLS for health checks and GraphQL introspection
    if (request.path === '/health' || request.path === '/graphql') {
      // For GraphQL, still set RLS if user exists
      if (request.path === '/graphql' && request.user) {
        // Continue to set RLS for GraphQL requests
      } else {
        return next.handle();
      }
    }

    const user = request.user;
    if (!user) {
      return next.handle();
    }

    // Create a transaction-scoped connection
    const connectionString = this.configService.get<string>('DATABASE_URL');
    if (!connectionString) {
      throw new Error('DATABASE_URL is required');
    }

    const client = postgres(connectionString);
    const db = drizzle(client, { schema });

    // Start transaction and set RLS variables
    await client`BEGIN`;
    await client`
      SET LOCAL app.current_user_id = ${user.userId};
      SET LOCAL app.current_org_id = ${user.tenantId};
      SET LOCAL app.is_super_admin = ${user.isSuperAdmin.toString()};
    `;

    // Attach transaction-bound db to request
    request.db = db;

    return next.handle().pipe(
      tap({
        next: async () => {
          await client`COMMIT`;
          await client.end();
        },
        error: async () => {
          await client`ROLLBACK`;
          await client.end();
        },
      }),
    );
  }
}

