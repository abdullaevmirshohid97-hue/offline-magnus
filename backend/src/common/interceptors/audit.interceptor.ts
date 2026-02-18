import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    if (method === 'GET') {
      return next.handle();
    }

    const user = request.user;
    const entity = context.getClass().name.replace('Controller', '');
    const ipAddress = request.ip || request.connection?.remoteAddress;
    const userAgent = request.headers['user-agent'];

    return next.handle().pipe(
      tap(async (response) => {
        try {
          let action: 'CREATE' | 'UPDATE' | 'DELETE' = 'CREATE';
          if (method === 'PATCH' || method === 'PUT') action = 'UPDATE';
          if (method === 'DELETE') action = 'DELETE';

          await this.prisma.auditLog.create({
            data: {
              clinicId: user?.clinicId || 'system',
              userId: user?.id || null,
              action,
              entity,
              entityId: response?.id || request.params?.id || null,
              newValues: method !== 'DELETE' ? (response || null) : null,
              ipAddress,
              userAgent,
            },
          });
        } catch (err) {
          console.error('Audit log error:', err.message);
        }
      }),
    );
  }
}
