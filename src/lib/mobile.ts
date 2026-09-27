export function haptic(pattern: number | number[] = 10) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
}

export function isValidCryptoAddress(address: string, symbol?: string): boolean {
  const value = address.trim();
  const token = symbol?.toUpperCase();
  const evm = /^0x[a-fA-F0-9]{40}$/;
  const bitcoin = /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/;
  const solana = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  const tron = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
  const xrp = /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/;
  const litecoin = /^(ltc1|[LM3])[a-zA-HJ-NP-Z0-9]{25,62}$/;
  const dogecoin = /^D{1}[5-9A-HJ-NP-U]{1}[1-9A-HJ-NP-Za-km-z]{32}$/;
  const cardano = /^(addr1|Ae2)[a-zA-Z0-9]{40,110}$/;

  if (['ETH', 'BNB', 'MATIC', 'USDT', 'USDC'].includes(token ?? '')) return evm.test(value) || tron.test(value);
  if (token === 'BTC') return bitcoin.test(value);
  if (token === 'SOL') return solana.test(value);
  if (token === 'TRX') return tron.test(value);
  if (token === 'XRP') return xrp.test(value);
  if (token === 'LTC') return litecoin.test(value);
  if (token === 'DOGE') return dogecoin.test(value);
  if (token === 'ADA') return cardano.test(value);
  return evm.test(value) || bitcoin.test(value) || solana.test(value) || tron.test(value) || xrp.test(value) || litecoin.test(value) || dogecoin.test(value) || cardano.test(value);
}