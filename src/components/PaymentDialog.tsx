import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { GooglePayMark } from './GooglePayMark';

type Props = {
  onClose: () => void;
};

const MERCHANT_VPA = '329508887008183@cnrb';
const MERCHANT_NAME = 'ABDUL NAZIR';
const MERCHANT_CODE = '5814';
const MERCHANT_PHONE = '9061216864';
const MERCHANT_NOTE = 'Corner Cafe';
const NPCI_REF_URL = 'http://npci.org/upi/schema/';

function buildUpiQuery(transactionRef: string): string {
  const params = new URLSearchParams({
    pa: MERCHANT_VPA,
    pn: MERCHANT_NAME,
    mc: MERCHANT_CODE,
    tr: transactionRef,
    tn: MERCHANT_NOTE,
    cu: 'INR',
    refUrl: NPCI_REF_URL,
  });
  return params.toString();
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below when Clipboard API is blocked in embedded WebViews.
    }
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textarea);
  return copied;
}

export function PaymentDialog({ onClose }: Props) {
  const [copiedField, setCopiedField] = useState<'upi' | 'phone' | null>(null);

  const transactionRef = useMemo(() => `CC${Date.now()}`, []);
  const upiQuery = useMemo(() => buildUpiQuery(transactionRef), [transactionRef]);
  const gpayHref = `gpay://upi/pay?${upiQuery}`;
  const upiHref = `upi://pay?${upiQuery}`;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const handleCopy = async (field: 'upi' | 'phone', value: string) => {
    const ok = await copyToClipboard(value);
    if (!ok) return;
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((current) => (current === field ? null : current));
    }, 2200);
  };

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="item-dialog payment-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-dialog-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">CANARA BANK MERCHANT UPI</span>
            <h2 id="payment-dialog-title">Pay Corner Cafe</h2>
            <p>Banking name: ABDUL NAZIR · Scan QR, copy UPI ID, or open your UPI app.</p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close payment options"
          >
            <X size={19} />
          </button>
        </div>

        <div className="payment-qr-box">
          <img
            src="./images/corner-cafe-upi-qr.png"
            alt="Corner Cafe Canara Bank UPI Merchant QR code for Abdul Nazir"
          />
          <div className="payment-qr-meta">
            <strong>Scan &amp; Pay with any UPI app</strong>
            <span>GPay · PhonePe · Paytm · BHIM</span>
            <a
              className="button-secondary payment-save-qr"
              href="./images/corner-cafe-upi-qr.png"
              download="corner-cafe-upi-qr.png"
            >
              <Download size={15} />
              Save QR code
            </a>
          </div>
        </div>

        <div className="payment-copy-list">
          <div className="payment-copy-row">
            <div className="payment-copy-info">
              <span>UPI ID</span>
              <strong>{MERCHANT_VPA}</strong>
            </div>
            <button
              type="button"
              className="button-secondary payment-copy-button"
              onClick={() => void handleCopy('upi', MERCHANT_VPA)}
            >
              {copiedField === 'upi' ? <Check size={15} /> : <Copy size={15} />}
              {copiedField === 'upi' ? 'Copied' : 'Copy UPI ID'}
            </button>
          </div>

          <div className="payment-copy-row">
            <div className="payment-copy-info">
              <span>GPay / Phone number</span>
              <strong>{MERCHANT_PHONE}</strong>
            </div>
            <button
              type="button"
              className="button-secondary payment-copy-button"
              onClick={() => void handleCopy('phone', MERCHANT_PHONE)}
            >
              {copiedField === 'phone' ? <Check size={15} /> : <Copy size={15} />}
              {copiedField === 'phone' ? 'Copied' : 'Copy number'}
            </button>
          </div>
        </div>

        <div className="payment-app-actions">
          <a className="button-primary" href={gpayHref}>
            <GooglePayMark className="payment-gpay-badge" />
            Open Google Pay
          </a>
          <a className="button-secondary" href={upiHref}>
            <ExternalLink size={16} />
            Any UPI app
          </a>
        </div>

        <p className="payment-note">
          If your bank restricts opening UPI apps directly from a browser, copy the UPI ID or phone
          number above and pay directly inside Google Pay, PhonePe, or Paytm.
        </p>
      </section>
    </div>
  );
}
