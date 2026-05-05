import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuditService } from './audit.service';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private auditService: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method?.toUpperCase();
    const shouldAudit = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(method);
    if (!shouldAudit) return next.handle();

    return next.handle().pipe(
      tap(async () => {
        await this.auditService.log({
          userId: request.user?.id ?? null,
          action: `${method} ${request.route?.path ?? request.url}`,
          entity: request.params?.id ? `${request.route?.path ?? request.url}:${request.params.id}` : request.route?.path ?? request.url,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
          metadata: {
            body: request.body,
          },
        });
      }),
    );
  }
}
