import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { join } from 'path';
import * as express from 'express';

@Injectable()
export class SpaMiddleware implements NestMiddleware {
  private staticServe: express.RequestHandler;
  private indexPath: string;

  constructor() {
    const publicPath = join(__dirname, '..', '..', 'public');
    this.indexPath = join(publicPath, 'index.html');
    this.staticServe = express.static(publicPath);
  }

  use(req: Request, res: Response, next: NextFunction) {
    // Try to serve the static file first (JS, CSS, images, etc.)
    this.staticServe(req, res, () => {
      // If static serving didn't find the file, serve index.html for SPA routing
      res.sendFile(this.indexPath);
    });
  }
}
