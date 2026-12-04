export interface CryptoWalletConfig {
  readonly network: 'TRON (TRC-20)';
  readonly networkShort: 'TRON';
  readonly tokenStandard: 'TRC-20';
  readonly acceptedAssets: readonly ['USDT (TRC-20)', 'TRX'];
  readonly primaryAsset: 'USDT (TRC-20)';
  readonly recipientAddress: 'TKqRRVz7WGqX7yjckzj6kbjGC1Yuj5PWzV';
  readonly warningBanner: string;
  readonly supportedWallets: readonly string[];
  readonly estimatedTrxPerUsdt: number;
}

export const CRYPTO_WALLET_CONFIG: CryptoWalletConfig = {
  network: 'TRON (TRC-20)',
  networkShort: 'TRON',
  tokenStandard: 'TRC-20',
  acceptedAssets: ['USDT (TRC-20)', 'TRX'],
  primaryAsset: 'USDT (TRC-20)',
  recipientAddress: 'TKqRRVz7WGqX7yjckzj6kbjGC1Yuj5PWzV',
  warningBanner:
    'Only send TRON (TRC-20) assets (e.g., USDT TRC-20 / TRX) to this address. Sending assets from other networks will result in permanent loss.',
  supportedWallets: ['TronLink', 'Trust Wallet', 'Binance', 'OKX Wallet'],
  estimatedTrxPerUsdt: 4.2,
};
