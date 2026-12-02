import { useState } from 'react';
import Core from '../../lib/core.js';
import { money } from '../../lib/ui.js';
import { useSession } from '../../context/SessionContext.jsx';
import { useModal, useToast } from '../../context/UiContext.jsx';
import { useCoreRev, useLivePoll } from '../../hooks/useCore.js';
import { useAttempt } from '../../hooks/useAttempt.js';
import Button from '../../components/ui/Button.jsx';
import { PageHeader } from '../../components/ui/Card.jsx';
import { Select } from '../../components/ui/Fields.jsx';
import Pill from '../../components/ui/Pill.jsx';
import { Actions, Sub, Table } from '../../components/ui/Table.jsx';
import ResumePayment from '../../components/booking/ResumePayment.jsx';
import { useInvoice } from '../../components/InvoiceDialog.jsx';

async function downloadSummaryPdf(a, patientName) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a5' });
  let y = 16;
  doc.setFontSize(14);
  doc.text('MEDIORA HOSPITAL', 14, y);
  y += 6;
  doc.setFontSize(10);
  doc.text('Ringkasan Kunjungan & Resep Digital', 14, y);
  y += 8;
  doc.line(14, y, 134, y);
  y += 7;
  doc.setFontSize(9);
  doc.text(`No. Antrean : ${a.label}`, 14, y); y += 5;
  doc.text(`Tanggal     : ${a.dateLabel}`, 14, y); y += 5;
  doc.text(`Pasien      : ${patientName || a.patientName || '-'}`, 14, y); y += 5;
  doc.text(`Dokter      : ${a.doctorName} (${a.deptName})`, 14, y); y += 8;

  const s = a.visitSummary || {};
  const addSection = (title, text) => {
    if (!text) return;
    doc.setFont(undefined, 'bold');
    doc.text(title, 14, y); y += 4.5;
    doc.setFont(undefined, 'normal');
    const lines = doc.splitTextToSize(String(text), 118);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 3;
  };
  addSection('Keluhan Utama:', s.chiefComplaint);
  addSection('Catatan / Diagnosis:', s.diagnosis);
  addSection('Anjuran Kontrol:', s.followUpNote);
  addSection('Daftar Obat / Resep:', s.prescription);
  doc.save(`mediora-summary-${a.label}.pdf`);
}

function RescheduleDialog({ appt }) {
  const { sess } = useSession();
  const { close } = useModal();
  const toast = useToast();
  const attempt = useAttempt();
  const dates = Core.doctorDates(appt.doctorId).filter((d) => d.open && d.date !== appt.date);
  const [date, setDate] = useState(dates[0]?.date || '');

  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted">
        Move <strong>{appt.label}</strong> with {appt.doctorName} ({appt.dateLabel}) to another available date.
      </p>
      {dates.length === 0 ? (
        <p className="text-sm text-bad">No other available dates in the next 14 days.</p>
      ) : (
        <Select label="New date" value={date} onChange={(e) => setDate(e.target.value)}>
          {dates.map((d) => (
            <option key={d.date} value={d.date}>
              {d.label} ({d.left} seats left)
            </option>
          ))}
        </Select>
      )}
      <div className="flex justify-end gap-2">
        <Button onClick={close}>Close</Button>
        <Button
          variant="primary"
          disabled={!date}
          onClick={() =>
            attempt(() => {
              const r = Core.reschedule(sess, appt.id, date);
              close();
              toast(`Rescheduled to ${r.dateLabel}. New number: ${r.label}.`, 'good');
            })
          }
        >
          Confirm reschedule
        </Button>
      </div>
    </div>
  );
}

/** FR-16: appointment history with statuses. FR-15 and 4.5: cancel before the cutoff. */
export default function Appointments() {
  useCoreRev();
  useLivePoll(30000);
  const { sess } = useSession();
  const { open, confirm } = useModal();
  const toast = useToast();
  const attempt = useAttempt();
  const showInvoice = useInvoice();
  const rows = Core.myAppts(sess);

  return (
    <>
      <PageHeader title="Appointments" subtitle="Your booking history. Only you can see these." />
      <Table heads={['Number', 'Doctor', 'Date', 'Status', 'Payment', 'Actions']}>
        {rows.map((a) => (
          <tr key={a.id}>
            <td className="tabular-nums font-bold">{a.label}</td>
            <td>
              {a.doctorName}
              <Sub>{a.deptName}</Sub>
            </td>
            <td className="whitespace-nowrap">{a.dateLabel}</td>
            <td>
              <Pill status={a.held ? 'Pending' : a.status} />
              {a.flags.unavailable && <Sub>Doctor unavailable</Sub>}
              {a.pharmacyStatus && (
                <Sub>
                  Farmasi:{' '}
                  {a.pharmacyStatus === 'pharmacy_queue'
                    ? 'Antrean Farmasi'
                    : a.pharmacyStatus === 'medicine_ready'
                      ? 'Obat Siap Diambil'
                      : 'Selesai'}
                </Sub>
              )}
              {a.cashierStatus && (
                <Sub>Kasir: {a.cashierStatus === 'cashier_pending' ? 'Menunggu Pembayaran' : 'Lunas'}</Sub>
              )}
            </td>
            <td>
              {a.payment && <Pill status={a.payment.status} />}
              {a.payment && <Sub>{money(a.payment.amount)}</Sub>}
            </td>
            <Actions>
              {a.held && (
                <Button size="sm" variant="primary" onClick={() => open('Complete your payment', <ResumePayment apptId={a.id} />)}>
                  Pay now
                </Button>
              )}
              {a.flags.unavailable && a.status === 'Booked' && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() =>
                    attempt(() => {
                      const r = Core.rebook(sess, a.id);
                      toast(`Moved to ${r.dateLabel}. Your new number is ${r.label}.`, 'good');
                    })
                  }
                >
                  Rebook next day
                </Button>
              )}
              {['Booked', 'Checked-in'].includes(a.status) && !a.held && !a.flags.unavailable && (
                <Button size="sm" onClick={() => open('Reschedule appointment', <RescheduleDialog appt={a} />)}>
                  Reschedule
                </Button>
              )}
              {(a.canCancel || a.held) && (
                <Button
                  size="sm"
                  variant="dangerOutline"
                  onClick={async () => {
                    const msg = a.held
                      ? 'Cancel this unpaid booking? The payment hold will be released and the slot freed.'
                      : 'Cancel this appointment? Your paid booking will be marked as Refund pending.';
                    if (await confirm(msg, 'Cancel appointment'))
                      attempt(() => {
                        Core.cancel(sess, a.id);
                        toast(a.held ? 'Booking cancelled and hold released.' : 'Appointment cancelled (refund pending).', 'good');
                      });
                  }}
                >
                  {a.flags.unavailable ? 'Refund' : 'Cancel'}
                </Button>
              )}
              {a.payment && a.payment.status !== 'Pending' && (
                <Button size="sm" onClick={() => showInvoice(a.payment.id)}>
                  Invoice
                </Button>
              )}
              {a.visitSummary && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => downloadSummaryPdf(a, sess?.name).catch(() => toast('Could not generate PDF.', 'bad'))}
                >
                  Unduh Ringkasan &amp; Resep (PDF)
                </Button>
              )}
              {a.status === 'Booked' && !a.canCancel && !a.held && <span className="text-[13px] text-muted">Cancellation closed. Contact the hospital.</span>}
              {a.status === 'Booked' && a.canCancel && !a.flags.unavailable && !a.held && (
                <span className="text-[13px] text-muted">Cancel until {Core.fmtDateTime(new Date(a.cancelBy).toISOString())}</span>
              )}
            </Actions>
          </tr>
        ))}
      </Table>
    </>
  );
}
