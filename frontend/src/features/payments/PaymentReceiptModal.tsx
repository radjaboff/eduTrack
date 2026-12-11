import { Check, Copy, Printer, Receipt } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Payment } from '@/api/types.planned';
import { Modal } from '@/components/shared/Modal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/useAuth';
import { PAYMENT_METHOD_LABELS } from '@/lib/enums';
import { formatDateTime, formatMoney, formatPhone } from '@/lib/format';

interface PaymentReceiptModalProps {
  payment: Payment | null;
  onClose: () => void;
}

// Kvitansiya matnini Telegram/SMS ga yuborish uchun formatlaydi
function buildReceiptText(payment: Payment, centerName: string, currency = 'UZS'): string {
  return [
    `${centerName} — To'lov kvitansiyasi #${payment.id}`,
    `O'quvchi: ${payment.student.fullName} (${formatPhone(payment.student.phone)})`,
    `Guruh: ${payment.group.name}`,
    `Summa: ${formatMoney(payment.amount, currency)}`,
    `To'lov usuli: ${PAYMENT_METHOD_LABELS[payment.method]}`,
    `Sana: ${formatDateTime(payment.paidAt)}`,
    payment.note ? `Izoh: ${payment.note}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

// Oq fonda toza chek chop etish oynasini ochadi
function openPrintReceiptWindow(payment: Payment, centerName: string, currency = 'UZS'): void {
  const win = window.open('', '_blank', 'width=420,height=640');
  if (!win) {
    toast.error("Brauzerda chop etish oynasini ochishga ruxsat bering");
    return;
  }

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const html = `<!doctype html>
<html lang="uz">
<head>
  <meta charset="utf-8" />
  <title>Chek #${payment.id}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 24px; max-width: 340px; }
    .header { text-align: center; border-bottom: 1px dashed #94a3b8; padding-bottom: 12px; margin-bottom: 14px; }
    .title { font-size: 16px; font-weight: 700; margin: 0 0 4px; }
    .sub { font-size: 12px; color: #475569; margin: 0; }
    .row { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; margin: 8px 0; }
    .label { color: #475569; }
    .value { font-weight: 600; text-align: right; }
    .total { border-top: 1px dashed #94a3b8; margin-top: 14px; padding-top: 12px; font-size: 16px; font-weight: 700; display: flex; justify-content: space-between; }
    .footer { margin-top: 18px; text-align: center; font-size: 11px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <p class="title">${escapeHtml(centerName)}</p>
    <p class="sub">To'lov kvitansiyasi #${payment.id}</p>
  </div>
  <div class="row"><span class="label">Sana:</span><span class="value">${escapeHtml(formatDateTime(payment.paidAt))}</span></div>
  <div class="row"><span class="label">O'quvchi:</span><span class="value">${escapeHtml(payment.student.fullName)}</span></div>
  <div class="row"><span class="label">Telefon:</span><span class="value">${escapeHtml(formatPhone(payment.student.phone))}</span></div>
  <div class="row"><span class="label">Guruh:</span><span class="value">${escapeHtml(payment.group.name)}</span></div>
  <div class="row"><span class="label">To'lov usuli:</span><span class="value">${escapeHtml(PAYMENT_METHOD_LABELS[payment.method])}</span></div>
  ${payment.note ? `<div class="row"><span class="label">Izoh:</span><span class="value">${escapeHtml(payment.note)}</span></div>` : ''}
  <div class="total"><span>Jami to'landi:</span><span>${escapeHtml(formatMoney(payment.amount, currency))}</span></div>
  <p class="footer">EduTrack CRM orqali shakllantirildi</p>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

// To'lov kvitansiyasini ko'rish, nusxalash va chop etish modali
export function PaymentReceiptModal({ payment, onClose }: PaymentReceiptModalProps) {
  const { center } = useAuth();
  const [copied, setCopied] = useState(false);

  const centerName = center?.name ?? "O'quv markazi";

  const handleCopy = async () => {
    if (!payment) return;
    try {
      await navigator.clipboard.writeText(buildReceiptText(payment, centerName));
      setCopied(true);
      toast.success('Kvitansiya matni nusxalandi');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Buferga nusxalab bo‘lmadi');
    }
  };

  return (
    <Modal
      open={Boolean(payment)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={payment ? `To'lov kvitansiyasi #${payment.id}` : "To'lov kvitansiyasi"}
      footer={
        payment ? (
          <>
            <Button variant="secondary" onClick={() => void handleCopy()}>
              {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              Matnni nusxalash
            </Button>
            <Button onClick={() => openPrintReceiptWindow(payment, centerName)}>
              <Printer className="h-4 w-4" />
              Chop etish
            </Button>
          </>
        ) : null
      }
    >
      {payment && (
        <div className="space-y-4">
          <div className="rounded-card border border-dashed border-border bg-bg p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-primary-600" />
                <span className="font-semibold text-text">{centerName}</span>
              </div>
              <Badge variant="info">{PAYMENT_METHOD_LABELS[payment.method]}</Badge>
            </div>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">O'quvchi</dt>
                <dd className="font-medium text-text text-right">{payment.student.fullName}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Telefon</dt>
                <dd className="text-text tabular-nums">{formatPhone(payment.student.phone)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Guruh</dt>
                <dd className="text-text text-right">{payment.group.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">To'lov vaqti</dt>
                <dd className="text-text tabular-nums">{formatDateTime(payment.paidAt)}</dd>
              </div>
              {payment.note && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Izoh</dt>
                  <dd className="text-muted text-right">{payment.note}</dd>
                </div>
              )}
            </dl>

            <div className="flex items-center justify-between border-t border-dashed border-border pt-3">
              <span className="text-sm font-medium text-muted">To'langan summa</span>
              <span className="text-lg font-semibold text-success tabular-nums">
                {formatMoney(payment.amount)}
              </span>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
