import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export type ReportPayload = {
  title: string;
  client: string;
  brand: string;
  period: string;
  generatedAt: string;
  kpis: { label: string; value: string; change: string }[];
  rows: { label: string; current: string; previous: string; change: string }[];
  notes: string[];
};

/** Builds a real PDF file in the browser, ready to download or attach. */
export function buildReportPdf(payload: ReportPayload): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const width = doc.internal.pageSize.getWidth();
  const ink: [number, number, number] = [25, 42, 67];
  const muted: [number, number, number] = [107, 122, 144];

  doc.setFillColor(246, 248, 252);
  doc.rect(0, 0, width, 96, 'F');
  doc.setTextColor(...ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(payload.brand || 'MetricHub', 40, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...muted);
  doc.text(payload.client, 40, 62);
  doc.text(`${payload.period} · generated ${payload.generatedAt}`, 40, 78);
  doc.setTextColor(...ink);
  doc.setFontSize(15);
  doc.text(payload.title, 40, 132);

  const kpiWidth = (width - 80) / Math.max(payload.kpis.length, 1);
  payload.kpis.forEach((kpi, i) => {
    const x = 40 + i * kpiWidth;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(kpi.label.toUpperCase(), x, 160);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...ink);
    doc.text(kpi.value, x, 182);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...muted);
    doc.text(kpi.change, x, 196);
  });

  autoTable(doc, {
    startY: 220,
    head: [['Period', 'Value', 'Previous', 'Change']],
    body: payload.rows.map((r) => [r.label, r.current, r.previous, r.change]),
    styles: { font: 'helvetica', fontSize: 9, textColor: ink, lineColor: [227, 233, 242], lineWidth: 0.5 },
    headStyles: { fillColor: [240, 244, 250], textColor: ink, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [250, 251, 253] },
    margin: { left: 40, right: 40 },
  });

  if (payload.notes.length) {
    const after = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 520;
    let y = after + 28;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...ink);
    doc.text('What changed', 40, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    payload.notes.forEach((note) => {
      y += 14;
      if (y > 780) {
        doc.addPage();
        y = 60;
      }
      doc.text(`• ${note}`, 44, y, { maxWidth: width - 88 });
    });
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(`${payload.brand || 'MetricHub'} · prepared for ${payload.client}`, 40, 820);
    doc.text(`Page ${p} of ${pages}`, width - 90, 820);
  }
  return doc;
}
