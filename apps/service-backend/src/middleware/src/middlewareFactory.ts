import assert from "assert";
import { Response, Request, NextFunction } from "express";

type Middleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

// Define the type for your Async Generator
type MyAsyncGenerator = () => AsyncGenerator<any, void, unknown>;

// JSON Middleware
export function json(processor: (req: Request) => Promise<any>): Middleware {
  async function middleware(req: Request, resp: Response, next: NextFunction) {
    try {
      const rc = await processor(req);
      resp.status(200).json(rc);
    } catch (e) {
      next(e);
    }
  }
  return middleware;
}

export function sse(
  producer: (req: Request) => AsyncGenerator<Exclude<unknown, undefined>>
): Middleware {
  async function middleware(req: Request, res: Response, next: NextFunction) {
    try {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      for await (const data of producer(req)) {
        // Ensure data is always defined
        assert(data !== undefined, "SSE producer yielded undefined data");

        // Send properly formatted SSE message
        res.write(JSON.stringify({ data }));
        res.write("\n");
      }

      res.end();
    } catch (e) {
      next(e);
    }
  }
  return middleware;
}


