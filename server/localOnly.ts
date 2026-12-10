// The server is meant for this computer only. Checking the Host header stops DNS rebinding
// (a foreign domain pointed at 127.0.0.1); checking Origin stops other websites from changing data.

import type { NextFunction, Request, Response } from 'express';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]']);
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const hostnameOf = (host: string): string | null => {
  try {
    return new URL(`http://${host}`).hostname;
  } catch {
    return null;
  }
};

const sameOrigin = (origin: string, host: string): boolean => {
  try {
    return new URL(origin).host === new URL(`http://${host}`).host;
  } catch {
    return false;
  }
};

export const localOnly = (req: Request, res: Response, next: NextFunction) => {
  const host = req.headers.host;
  if (!host || !LOCAL_HOSTNAMES.has(hostnameOf(host) ?? '')) {
    return res.status(403).json({ error: 'Zugriff nur über localhost erlaubt.' });
  }
  const origin = req.headers.origin;
  // Requests without Origin don't come from another website (curl, same-origin GET).
  if (!SAFE_METHODS.has(req.method) && origin !== undefined && !sameOrigin(origin, host)) {
    return res.status(403).json({ error: 'Anfragen von anderen Websites sind nicht erlaubt.' });
  }
  next();
};
