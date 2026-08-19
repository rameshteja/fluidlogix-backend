import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  success: boolean;
  statusCode: number;
  message?: string;
  data: T;
  meta?: any;
  timestamp: string;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, Response<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    const ctx = context.switchToHttp();
    const response = ctx.getResponse();
    const statusCode = response.statusCode;

    return next.handle().pipe(
      map((result) => {
        // If response is already in standard format (e.g., has data & success attributes)
        if (
          result &&
          typeof result === 'object' &&
          'data' in result &&
          'success' in result
        ) {
          return {
            ...result,
            statusCode: result.statusCode || statusCode,
            timestamp: new Date().toISOString(),
          };
        }

        // If result has meta and data attributes (paginated)
        if (
          result &&
          typeof result === 'object' &&
          'data' in result &&
          ('total' in result || 'meta' in result)
        ) {
          const { data, meta, message, ...restMeta } = result;
          return {
            success: true,
            statusCode,
            message: message || 'Operation completed successfully',
            data,
            meta: meta || restMeta,
            timestamp: new Date().toISOString(),
          };
        }

        return {
          success: true,
          statusCode,
          message: 'Operation completed successfully',
          data: result,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
