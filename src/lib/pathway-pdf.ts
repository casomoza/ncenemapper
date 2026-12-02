import jsPDF from "jspdf";
import autoTable, { type CellHookData } from "jspdf-autotable";
import type { Course, ElectiveGroup, Program } from "@/lib/program";
import { findElectiveGroup } from "@/lib/program";
import norcoLogo from "@/assets/norco-logo.png";

const CLARET: [number, number, number] = [137, 23, 40];
const BURGUNDY: [number, number, number] = [78, 7, 21];
const GOLD: [number, number, number] = [224, 186, 113];
const INK: [number, number, number] = [36, 30, 28];
const MUTED: [number, number, number] = [102, 90, 82];
const TERM_ORDER = ["Summer", "Fall", "Winter", "Spring"];

/** Shared Norco branding for every generated PDF. */
export const BRAND = { CLARET, BURGUNDY, GOLD, INK, MUTED };

export type NorcoLogo = { dataUrl: string; width: number; height: number };

export async function loadNorcoLogo(): Promise<NorcoLogo | undefined> {
  try {
    const blob = await (await fetch(norcoLogo)).blob();
    const dataUrl = await new Promise<string | undefined>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : undefined);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    if (!dataUrl) return undefined;
    const size = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = reject;
      img.src = dataUrl;
    });
    return { dataUrl, ...size };
  } catch {
    return undefined;
  }
}

export async function loadNorcoLogoDataUrl(): Promise<string | undefined> {
  return (await loadNorcoLogo())?.dataUrl;
}

/** Draw the logo fitted inside a max box, preserving its native aspect ratio. Returns the drawn width. */
export function addNorcoLogo(
  doc: jsPDF,
  logo: NorcoLogo,
  x: number,
  y: number,
  maxWidth: number,
  maxHeight: number,
): number {
  const scale = Math.min(maxWidth / logo.width, maxHeight / logo.height);
  const w = logo.width * scale;
  const h = logo.height * scale;
  doc.addImage(logo.dataUrl, "PNG", x, y, w, h, undefined, "FAST");
  return w;
}

type PdfOptions = {
  title: string;
  includeSummary: boolean;
  showSatisfies: boolean;
  showTerms: boolean;
  showCheckboxes: boolean;
  counselorNotice: string;
  activeFilters: string;
  logo?: NorcoLogo;
  selectedCourse: (course: Course) => { code: string; title: string };
};

type PdfProgram = Pick<Program, "id" | "name" | "degreeType" | "cluster" | "description" | "totalUnits" | "electives">;

type PathwayMapEntry = {
  course: Course;
  selected: { code: string; title: string };
  titleLines: string[];
};

type PathwayMapCell = {
  content: "";
  mapEntries: PathwayMapEntry[];
  termUnits: number;
  styles: { minCellHeight: number };
};

const ELECTIVE_ACCENT: [number, number, number] = [45, 105, 102];
const MINI_TERMS = [
  { label: "F", term: "Fall" },
  { label: "W", term: "Winter" },
  { label: "Sp", term: "Spring" },
  { label: "Su", term: "Summer" },
] as const;

function mapEntryHeight(entry: PathwayMapEntry, fontSize: number): number {
  return fontSize + 3 + entry.titleLines.length * (fontSize + 1.7) + 18;
}

function drawMiniTermGrid(doc: jsPDF, course: Course, x: number, y: number): number {
  const offered = new Set(
    [course.semester, ...(course.termsOffered ?? [])].map((term) => term.toLowerCase()),
  );
  const cellWidth = 17;
  const cellHeight = 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.4);
  doc.setLineWidth(0.35);
  MINI_TERMS.forEach(({ label, term }, index) => {
    const cellX = x + index * (cellWidth + 1);
    const isOffered = offered.has(term.toLowerCase());
    doc.setFillColor(...(isOffered ? CLARET : ([237, 234, 228] as [number, number, number])));
    doc.setDrawColor(...(isOffered ? CLARET : ([213, 208, 199] as [number, number, number])));
    doc.rect(cellX, y, cellWidth, cellHeight, "FD");
    doc.setTextColor(...(isOffered ? ([255, 255, 255] as [number, number, number]) : ([155, 150, 143] as [number, number, number])));
    doc.text(label, cellX + cellWidth / 2, y + 7, { align: "center" });
  });
  return MINI_TERMS.length * (cellWidth + 1) - 1;
}

function drawDeBadge(doc: jsPDF, x: number, baseline: number): void {
  doc.setFillColor(...GOLD);
  doc.setDrawColor(...GOLD);
  doc.roundedRect(x, baseline - 7, 16, 9, 1.5, 1.5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.6);
  doc.setTextColor(...BURGUNDY);
  doc.text("DE", x + 8, baseline - 1, { align: "center" });
}

function drawPathwayMapCell(doc: jsPDF, data: CellHookData, fontSize: number): void {
  const raw = data.cell.raw;
  if (typeof raw !== "object" || raw === null || !("mapEntries" in raw)) return;
  const { mapEntries, termUnits } = raw as PathwayMapCell;
  const { x, y, width } = data.cell;
  const textX = x + 10;
  const right = x + width - 4;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(fontSize - 0.3);
  doc.setTextColor(...MUTED);
  doc.text(`${termUnits} units`, textX, y + 10);

  let cursor = y + 17;
  for (const entry of mapEntries) {
    const { course, selected, titleLines } = entry;
    const entryHeight = mapEntryHeight(entry, fontSize);
    const isElective = /^ELEC\s/i.test(course.code);
    doc.setFillColor(...(isElective ? ELECTIVE_ACCENT : CLARET));
    doc.rect(x + 3, cursor, 3, entryHeight - 4, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontSize + 1);
    doc.setTextColor(...INK);
    const codeBaseline = cursor + fontSize + 1;
    doc.text(selected.code, textX, codeBaseline);
    let markerX = textX + doc.getTextWidth(selected.code) + 3;
    if (course.dualEnrollment) {
      drawDeBadge(doc, markerX, codeBaseline);
      markerX += 19;
    }
    if (course.prerequisite) {
      doc.setFontSize(fontSize + 2);
      doc.setTextColor(...BURGUNDY);
      doc.text("†", markerX, codeBaseline);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(fontSize + 0.7);
    doc.setTextColor(...BURGUNDY);
    const titleBaseline = codeBaseline + fontSize + 2.7;
    doc.text(titleLines, textX, titleBaseline, { lineHeightFactor: 1.08 });

    const metadataY = titleBaseline + (titleLines.length - 1) * (fontSize + 1.7) + 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(fontSize - 0.2);
    doc.setTextColor(...MUTED);
    doc.text(
      `${course.units} units${course.optional ? " · Optional" : ""}`,
      textX,
      metadataY + 7,
    );
    drawMiniTermGrid(doc, course, right - 71, metadataY);
    cursor += entryHeight;
  }
}

function drawPathwayMapLegend(doc: jsPDF, margin: number): void {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.4);
  doc.setTextColor(...BURGUNDY);
  doc.text("HOW TO READ EACH COURSE", margin, 556);

  const itemY = 564;
  doc.setFillColor(...CLARET);
  doc.rect(margin, itemY, 3, 10, "F");
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...INK);
  doc.text("Core", margin + 8, itemY + 7);

  doc.setFillColor(...ELECTIVE_ACCENT);
  doc.rect(margin + 52, itemY, 3, 10, "F");
  doc.text("Elective", margin + 60, itemY + 7);

  drawDeBadge(doc, margin + 122, itemY + 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...INK);
  doc.text("Dual Enrollment", margin + 143, itemY + 7);

  const legendCourse = { semester: "Fall", termsOffered: ["Fall", "Spring"] } as Course;
  const gridWidth = drawMiniTermGrid(doc, legendCourse, margin + 232, itemY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...INK);
  doc.text("Filled terms = offered", margin + 232 + gridWidth + 7, itemY + 7);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...BURGUNDY);
  doc.text("†", margin + 424, itemY + 8);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.4);
  doc.setTextColor(...INK);
  doc.text("Prerequisite (details on page 2)", margin + 434, itemY + 7);
}

function categoryLabel(course: Course): string {
  if (/^ELEC\s/i.test(course.code)) return "Elective";
  return course.category === "core" ? "Core" : "GE";
}

function courseLabels(course: Course): string[] {
  const labels = [categoryLabel(course)];
  if (course.dualEnrollment) labels.push("Dual Enroll");
  const offered = Array.from(new Set([course.semester, ...(course.termsOffered ?? [])]));
  if (offered.length > 1) labels.push(`Flexible: ${offered.join(", ")}`);
  if (course.optional) labels.push("Optional");
  return labels;
}

export function createPathwayPdf(
  program: PdfProgram,
  courses: Course[],
  options: PdfOptions,
): jsPDF {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "letter" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 34;
  const contentWidth = pageWidth - margin * 2;

  const addBrand = () => {
    doc.setFillColor(...CLARET);
    doc.rect(0, 0, pageWidth, 7, "F");
  };

  addBrand();
  if (options.logo) {
    addNorcoLogo(doc, options.logo, margin, 20, 112, 40);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...CLARET);
    doc.text("NORCO COLLEGE", margin, 43);
  }

  const titleX = options.logo ? 160 : margin;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...BURGUNDY);
  doc.text(doc.splitTextToSize(options.title || program.name, pageWidth - titleX - margin), titleX, 31);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`${program.degreeType}  |  ${program.cluster}`, titleX, 53, { maxWidth: pageWidth - titleX - margin });

  const includedUnits = courses.reduce((sum, course) => sum + course.units, 0);
  let y = 76;
  doc.setFillColor(250, 244, 218);
  doc.setDrawColor(...GOLD);
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...BURGUNDY);
  doc.text(`${includedUnits} units shown  |  ${courses.length} courses  |  Program total: ${program.totalUnits} units`, margin + 10, y + 13);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...INK);
  doc.text(doc.splitTextToSize(options.counselorNotice, contentWidth - 20), margin + 10, y + 25);
  y += 44;

  if (options.includeSummary) {
    const summary = [
      program.description,
      `Requirements shown: ${options.activeFilters}`,
      "This PDF reflects the selected requirements, course choices, and personal term arrangement shown on the map.",
    ].filter(Boolean).join("  ");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    const lines = doc.splitTextToSize(summary, contentWidth);
    doc.text(lines.slice(0, 4), margin, y);
    y += Math.min(lines.length, 4) * 9 + 8;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...BURGUNDY);
  doc.text("Course pathway", margin, y);
  y += 6;

  const years = Array.from(new Set(courses.map((course) => course.year))).sort((a, b) => a - b);
  const mapFontSize = courses.length > 34 ? 6 : courses.length > 24 ? 6.5 : 7;
  const mapRows = years.map((year) => {
    const yearCourses = courses.filter((course) => course.year === year);
    const yearUnits = yearCourses.reduce((sum, course) => sum + course.units, 0);
    const termCells: (string | PathwayMapCell)[] = TERM_ORDER.map((term) => {
      const termCourses = yearCourses.filter((course) => course.semester === term);
      if (termCourses.length === 0) return "—";
      const termUnits = termCourses.reduce((sum, course) => sum + course.units, 0);
      const mapEntries = termCourses.map((course): PathwayMapEntry => {
        const selected = options.selectedCourse(course);
        return {
          course,
          selected,
          titleLines: doc.splitTextToSize(selected.title, 139) as string[],
        };
      });
      const minCellHeight = 21 + mapEntries.reduce(
        (height, entry) => height + mapEntryHeight(entry, mapFontSize),
        0,
      );
      return { content: "", mapEntries, termUnits, styles: { minCellHeight } };
    });
    return [`Year ${year}\n${yearUnits} units`, ...termCells];
  });

  autoTable(doc, {
    startY: y,
    head: [["Year", ...TERM_ORDER]],
    body: mapRows,
    theme: "grid",
    margin: { left: margin, right: margin, bottom: 66 },
    styles: { font: "helvetica", fontSize: mapFontSize, cellPadding: 3, textColor: INK, valign: "top", overflow: "linebreak" },
    headStyles: { fillColor: CLARET, textColor: [255, 255, 255], fontStyle: "bold", halign: "center" },
    columnStyles: { 0: { cellWidth: 48, fontStyle: "bold", fillColor: [250, 244, 218] } },
    rowPageBreak: "avoid",
    didDrawCell: (data) => {
      if (data.section === "body" && data.column.index > 0) {
        drawPathwayMapCell(doc, data, mapFontSize);
      }
    },
    didDrawPage: addBrand,
  });

  const lastMapPage = doc.getNumberOfPages();
  doc.setPage(1);
  drawPathwayMapLegend(doc, margin);
  doc.setPage(lastMapPage);
  doc.addPage();
  addBrand();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...BURGUNDY);
  doc.text("Course details", margin, 28);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text("Plain-text labels replace interactive map controls in this print version.", margin, 40);
  doc.text("† on page 1 marks a prerequisite; full prerequisite details are included below.", margin, 50);

  const detailHead = [
    ...(options.showCheckboxes ? ["Done"] : []),
    ...(options.showTerms ? ["Year / Term"] : ["Year"]),
    "Course",
    "Title",
    "Units",
    "Print notes",
    ...(options.showSatisfies ? ["Satisfies"] : []),
  ];
  const sortedCourses = [...courses].sort((a, b) =>
    a.year - b.year || TERM_ORDER.indexOf(a.semester) - TERM_ORDER.indexOf(b.semester),
  );
  const detailRows = sortedCourses.map((course) => {
    const selected = options.selectedCourse(course);
    const group = findElectiveGroup(program, course.code);
    const notes = [
      ...courseLabels(course),
      ...(course.prerequisite ? [`Prereq: ${course.prerequisite}`] : []),
      ...(group?.options.length ? [`${group.options.length} qualifying courses — see Elective options`] : []),
    ].join("; ");
    return [
      ...(options.showCheckboxes ? ["[  ]"] : []),
      options.showTerms ? `Y${course.year} · ${course.semester}` : `Year ${course.year}`,
      selected.code,
      selected.title,
      String(course.units),
      notes,
      ...(options.showSatisfies ? [(course.satisfies ?? []).join("; ")] : []),
    ];
  });
  const compact = courses.length > 36;
  autoTable(doc, {
    startY: 58,
    head: [detailHead],
    body: detailRows,
    theme: "grid",
    margin: { left: margin, right: margin, bottom: 30 },
    styles: { font: "helvetica", fontSize: compact ? 5.7 : 6.5, cellPadding: compact ? 1.6 : 2.1, overflow: "linebreak", textColor: INK, valign: "middle" },
    headStyles: { fillColor: CLARET, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 248, 243] },
    columnStyles: options.showCheckboxes ? { 0: { cellWidth: 24, halign: "center" }, 1: { cellWidth: 52 }, 2: { cellWidth: 60 }, 4: { cellWidth: 28, halign: "center" } } : { 0: { cellWidth: 52 }, 1: { cellWidth: 60 }, 3: { cellWidth: 28, halign: "center" } },
    rowPageBreak: "avoid",
    didDrawPage: addBrand,
  });

  // Elective options appendix: compact code + title list for each elective group used in this pathway.
  const usedGroups: ElectiveGroup[] = [];
  for (const course of sortedCourses) {
    const g = findElectiveGroup(program, course.code);
    if (g && g.options.length && !usedGroups.includes(g)) usedGroups.push(g);
  }
  if (usedGroups.length) {
    const pageHeight = doc.internal.pageSize.getHeight();
    let ey = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
    if (ey > pageHeight - 110) {
      doc.addPage();
      addBrand();
      ey = 32;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...BURGUNDY);
    doc.text("Elective options", margin, ey);
    autoTable(doc, {
      startY: ey + 6,
      head: [["Elective", "Requirement", "Qualifying courses (choose from)"]],
      body: usedGroups.map((g) => [
        `ELEC ${g.groupCode.replace(/^ELEC\s+/i, "")}\n${g.title}`,
        g.unitsNote || "Choose from list",
        g.options.map((o) => `${o.code} ${o.title}`.trim()).join(";  "),
      ]),
      theme: "grid",
      margin: { left: margin, right: margin, bottom: 30 },
      styles: { font: "helvetica", fontSize: 6.8, cellPadding: 3, overflow: "linebreak", textColor: INK, valign: "top" },
      headStyles: { fillColor: CLARET, textColor: [255, 255, 255], fontStyle: "bold" },
      columnStyles: { 0: { cellWidth: 120, fontStyle: "bold" }, 1: { cellWidth: 90 } },
      rowPageBreak: "avoid",
      didDrawPage: addBrand,
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(220, 210, 195);
    doc.line(margin, 588, pageWidth - margin, 588);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text("Norco College Program Pathways · Information is advisory; confirm requirements with a counselor.", margin, 600);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, 600, { align: "right" });
  }

  return doc;
}