import { jsPDF } from 'jspdf';

export async function exportToPDF(title: string, content: string): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const margin = 15;
  const pageWidth = 210 - margin * 2;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(37, 99, 235); // Brand blue
  doc.text('MyGoogleSearchAi Report', margin, 20);

  doc.setFontSize(12);
  doc.setTextColor(51, 65, 85);
  doc.text(`Query / Title: ${title}`, margin, 28);

  doc.setLineWidth(0.5);
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, 32, 210 - margin, 32);

  // Content Body
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);

  // Clean Markdown formatting tags for PDF body
  const cleanContent = content
    .replace(/^#+\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/```[a-z]*\n?/gi, '');

  const splitLines = doc.splitTextToSize(cleanContent, pageWidth);
  let cursorY = 40;

  for (let i = 0; i < splitLines.length; i++) {
    if (cursorY > 280) {
      doc.addPage();
      cursorY = 20;
    }
    doc.text(splitLines[i], margin, cursorY);
    cursorY += 6;
  }

  const safeFilename = title.toLowerCase().replace(/[^a-z0-9]/g, '_').substring(0, 30);
  doc.save(`${safeFilename || 'mygooglesearchai'}_answer.pdf`);
}
