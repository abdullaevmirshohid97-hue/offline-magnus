'use client';

import { useApp } from '@/lib/i18n';
import { formatCurrency } from '@/lib/api';

interface ReceiptItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface ReceiptData {
  invoiceNumber: string;
  date: string;
  patient: { name: string; phone?: string };
  items: ReceiptItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  amountPaid: number;
  cashierName?: string;
}

export default function ReceiptPrint({ data, onClose }: { data: ReceiptData; onClose: () => void }) {
  const { t } = useApp();

  const handlePrint = () => {
    window.print();
  };

  const methodLabel = (m: string) => {
    switch (m) {
      case 'CASH': return t.billing.cash;
      case 'CARD': return t.billing.card;
      case 'BANK_TRANSFER': return t.billing.bankTransfer;
      default: return t.billing.other;
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ width: 400, padding: 24 }} onClick={(e) => e.stopPropagation()}>
        <div className="flex-between mb-4">
          <h2 style={{ margin: 0 }}>{t.billing.printReceipt}</h2>
          <div className="flex gap-2">
            <button className="btn btn-primary btn-sm" onClick={handlePrint}>{t.common.print}</button>
            <button className="btn btn-outline btn-sm" onClick={onClose}>{t.common.close}</button>
          </div>
        </div>

        <div className="receipt-print" id="receipt">
          <div className="receipt-header">
            <h2>{t.receipt.clinicName}</h2>
            <div style={{ fontSize: 10 }}>{t.receipt.receipt}</div>
          </div>

          <div className="receipt-line">
            <span>{t.receipt.date}:</span>
            <span>{new Date(data.date).toLocaleString()}</span>
          </div>
          <div className="receipt-line">
            <span>{t.receipt.invoice}:</span>
            <span>{data.invoiceNumber}</span>
          </div>
          <div className="receipt-line">
            <span>{t.receipt.patient}:</span>
            <span>{data.patient.name}</span>
          </div>
          {data.patient.phone && (
            <div className="receipt-line">
              <span>{t.billing.phone}:</span>
              <span>{data.patient.phone}</span>
            </div>
          )}

          <div className="receipt-divider" />

          <div style={{ marginBottom: 4 }}>
            <div className="receipt-line" style={{ fontWeight: 'bold', fontSize: 11 }}>
              <span>{t.receipt.procedure}</span>
              <span>{t.receipt.total}</span>
            </div>
          </div>

          {data.items.map((item, i) => (
            <div key={i}>
              <div style={{ fontSize: 11 }}>{item.description}</div>
              <div className="receipt-line" style={{ fontSize: 11, paddingLeft: 8 }}>
                <span>{item.quantity} x {formatCurrency(item.unitPrice)}</span>
                <span>{formatCurrency(item.total)}</span>
              </div>
            </div>
          ))}

          <div className="receipt-divider" />

          <div className="receipt-line">
            <span>{t.receipt.subtotal}:</span>
            <span>{formatCurrency(data.subtotal)}</span>
          </div>
          {data.discount > 0 && (
            <div className="receipt-line">
              <span>{t.receipt.discount}:</span>
              <span>-{formatCurrency(data.discount)}</span>
            </div>
          )}
          <div className="receipt-line receipt-total">
            <span>{t.receipt.grandTotal}:</span>
            <span>{formatCurrency(data.total)} {t.common.currency}</span>
          </div>

          <div className="receipt-divider" />

          <div className="receipt-line">
            <span>{t.receipt.paymentMethod}:</span>
            <span>{methodLabel(data.paymentMethod)}</span>
          </div>
          <div className="receipt-line">
            <span>{t.receipt.amountPaid}:</span>
            <span>{formatCurrency(data.amountPaid)} {t.common.currency}</span>
          </div>

          {data.cashierName && (
            <>
              <div className="receipt-divider" />
              <div className="receipt-line">
                <span>{t.receipt.cashier}:</span>
                <span>{data.cashierName}</span>
              </div>
            </>
          )}

          <div className="receipt-footer">
            <p>{t.receipt.thankYou}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
