import QRCode from 'qrcode';

/**
 * Calcula CRC16-CCITT (0xFFFF) exigido pelo padrão BRCode / PIX do Banco Central
 */
function crc16CCITT(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function emvField(id, value) {
  const str = String(value || '');
  const len = String(str.length).padStart(2, '0');
  return `${id}${len}${str}`;
}

function sanitizeAscii(str = '', maxLen = 25) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .slice(0, maxLen)
    .toUpperCase();
}

/**
 * Gera código PIX Copia-e-Cola oficial (EMVCo BRCode) + imagem QR Code Base64
 */
export async function generatePixCharge({
  pixKey,
  merchantName = 'SUA EMPRESA',
  merchantCity = 'SAO PAULO',
  amount = 0,
  txid = 'OMNIBOT01',
  description = ''
}) {
  const cleanKey = String(pixKey || 'contato@suaempresa.com.br').trim();
  const name = sanitizeAscii(merchantName || 'LOJA OMNIBOT', 25) || 'LOJA OMNIBOT';
  const city = sanitizeAscii(merchantCity || 'BRASIL', 15) || 'BRASIL';
  const cleanTxid = sanitizeAscii(txid || 'OMNIBOT', 20).replace(/\s+/g, '') || '***';

  const gui = emvField('00', 'br.gov.bcb.pix');
  const keyField = emvField('01', cleanKey);
  const descField = description ? emvField('02', sanitizeAscii(description, 40)) : '';
  const merchantAccountInfo = emvField('26', gui + keyField + descField);

  const numAmount = Number(amount || 0);
  const amountField = numAmount > 0 ? emvField('54', numAmount.toFixed(2)) : '';

  const additionalData = emvField('62', emvField('05', cleanTxid));

  const basePayload =
    emvField('00', '01') + // Payload Format Indicator
    merchantAccountInfo +
    emvField('52', '0000') + // Merchant Category Code
    emvField('53', '986') + // Moeda BRL (986)
    amountField +
    emvField('58', 'BR') +
    emvField('59', name) +
    emvField('60', city) +
    additionalData +
    '6304'; // CRC16 header

  const crc = crc16CCITT(basePayload);
  const pixCopyPaste = basePayload + crc;

  const qrDataUrl = await QRCode.toDataURL(pixCopyPaste, {
    margin: 2,
    width: 280,
    color: { dark: '#0f172a', light: '#ffffff' }
  });

  return {
    pixCopyPaste,
    qrDataUrl,
    amount: numAmount,
    pixKey: cleanKey,
    merchantName: name
  };
}
