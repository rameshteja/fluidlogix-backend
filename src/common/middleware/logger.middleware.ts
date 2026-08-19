import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl, ip } = req;
    const userAgent = req.get('user-agent') || '';
    const correlationId = (req.get('x-correlation-id') as string) || uuidv4();
    const startTime = Date.now();

    // Attach correlation ID to response headers
    res.setHeader('x-correlation-id', correlationId);

    res.on('finish', () => {
      const { statusCode } = res;
      const contentLength = res.get('content-length') || 0;
      const duration = Date.now() - startTime;

      this.logger.log(
        `[${correlationId}] ${method} ${originalUrl} ${statusCode} ${contentLength}b - ${duration}ms - ${ip} "${userAgent}"`,
      );
    });

    next();
  }
}
