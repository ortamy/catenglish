import type { Express, Request, Response } from 'express';
/**
 * Intentionally disabled HTTP contract until a real approved provider,
 * durable ledger and account-bound unique-address checkout are verified.
 * The old staging env flag cannot enable shared-wallet TXID redemption.
 */
export function registerDisabledCryptoCheckoutRoutes(
  app: Pick<Express, 'get' | 'post'>,
  allowVerify: (req: Request, res: Response) => boolean
): void {
  app.get('/api/crypto/status', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control','no-store');
    res.json({checkoutAvailable:false});
  });
  app.post('/api/crypto/verify-tron', (req: Request, res: Response) => {
    if (!allowVerify(req,res)) return;
    res.setHeader('Cache-Control','no-store');
    const txid = typeof req.body?.txid === 'string' ? req.body.txid.trim() : '';
    if (!/^[0-9a-fA-F]{64}$/.test(txid)) {
      res.status(400).json({verified:false,verificationStatus:'invalid_txid',error:'A valid 64-character hexadecimal TRON TXID is required.'});
      return;
    }
    res.status(503).json({verified:false,verificationStatus:'network_unavailable',
      error:'Crypto redemption is unavailable. Do not send a payment. If you already sent funds, contact support with the transaction reference.'});
  });
}
