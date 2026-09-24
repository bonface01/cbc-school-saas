import PDFDocument from "pdfkit";

export interface ReportCardSubjectRow {
  subjectName: string;
  score: number;
  competencyLevel: string | null;
}

export interface ReportCardData {
  schoolName: string;
  studentName: string;
  admissionNumber: string;
  className: string;
  streamName: string;
  examName: string;
  term: string;
  academicYear: number;
  subjects: ReportCardSubjectRow[];
  mean: number | null;
  rank: number | null;
  outOf: number;
}

const PAGE_MARGIN = 50;
const TABLE_RIGHT_EDGE = 545;
const COLUMN_X = {
  subject: PAGE_MARGIN,
  score: PAGE_MARGIN + 280,
  competency: PAGE_MARGIN + 360,
};

function formatTerm(term: string): string {
  return term.replace("_", " ");
}

function ordinal(n: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0]}`;
}

/**
 * Draws one report card at the current position in `doc`. Does not call
 * doc.end() or doc.addPage() — callers compose single vs. bulk PDFs by
 * wrapping this per student.
 */
export function drawReportCard(
  doc: PDFKit.PDFDocument,
  data: ReportCardData
): void {
  doc.fontSize(18).font("Helvetica-Bold").text(data.schoolName, { align: "center" });
  doc.fontSize(12).font("Helvetica").text("Student Report Card", { align: "center" });
  doc.moveDown(1.5);

  doc.fontSize(10);
  const infoLine = (label: string, value: string) => {
    doc.font("Helvetica-Bold").text(label, { continued: true }).font("Helvetica").text(value);
  };
  infoLine("Exam: ", `${data.examName} (${formatTerm(data.term)}, ${data.academicYear})`);
  infoLine("Student: ", data.studentName);
  infoLine("Admission No: ", data.admissionNumber);
  infoLine("Class: ", `${data.className} - ${data.streamName}`);
  doc.moveDown(1);

  doc.font("Helvetica-Bold").fontSize(10);
  const headerY = doc.y;
  doc.text("Subject", COLUMN_X.subject, headerY);
  doc.text("Score", COLUMN_X.score, headerY);
  doc.text("Competency", COLUMN_X.competency, headerY);
  doc.moveDown(0.5);
  doc.moveTo(PAGE_MARGIN, doc.y).lineTo(TABLE_RIGHT_EDGE, doc.y).stroke();
  doc.moveDown(0.4);

  doc.font("Helvetica").fontSize(10);
  if (data.subjects.length === 0) {
    doc.text("No scores recorded yet.");
  } else {
    for (const subject of data.subjects) {
      const rowY = doc.y;
      doc.text(subject.subjectName, COLUMN_X.subject, rowY);
      doc.text(subject.score.toString(), COLUMN_X.score, rowY);
      doc.text(subject.competencyLevel ?? "-", COLUMN_X.competency, rowY);
      doc.moveDown(0.6);
    }
  }

  doc.moveDown(0.3);
  doc.moveTo(PAGE_MARGIN, doc.y).lineTo(TABLE_RIGHT_EDGE, doc.y).stroke();
  doc.moveDown(0.6);

  doc.font("Helvetica-Bold").fontSize(11);
  doc.text(`Mean: ${data.mean !== null ? data.mean.toFixed(1) : "N/A"}`);
  doc.text(
    `Class Rank: ${
      data.rank !== null ? `${ordinal(data.rank)} out of ${data.outOf}` : "Not ranked"
    }`
  );
}

function newPdfDoc() {
  return new PDFDocument({ size: "A4", margin: PAGE_MARGIN, bufferPages: true });
}

function collectPdfBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
}

export async function generateSingleReportCardPdf(
  data: ReportCardData
): Promise<Buffer> {
  const doc = newPdfDoc();
  const done = collectPdfBuffer(doc);
  drawReportCard(doc, data);
  doc.end();
  return done;
}

export async function generateBulkReportCardsPdf(
  dataList: ReportCardData[]
): Promise<Buffer> {
  const doc = newPdfDoc();
  const done = collectPdfBuffer(doc);

  if (dataList.length === 0) {
    doc.fontSize(12).text("No active students enrolled in this class.");
  } else {
    dataList.forEach((data, index) => {
      if (index > 0) doc.addPage();
      drawReportCard(doc, data);
    });
  }

  doc.end();
  return done;
}
