import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportToExcel = (data, fileName) => {
  try {

    if (!Array.isArray(data) || data.length === 0) {
      console.error(
        "Export failed: Data must be a non-empty array of objects."
      );
      return;
    }
    if (
      typeof data[0] !== "object" ||
      data[0] === null ||
      Array.isArray(data[0])
    ) {
      console.error(
        "Export failed: Data array must contain at least one object."
      );
      return;
    }

    if (!fileName) {
      fileName = "export";
    }

    const worksheet = XLSX.utils.json_to_sheet(data);

    // Auto-adjust column widths based on longest content in each column
    const objectMaxLength = [];
    data.forEach((row) => {
      if (typeof row !== "object" || row === null) return;
      Object.values(row).forEach((val, i) => {
        let str;
        if (val === null || val === undefined) {
          str = "";
        } else if (
          typeof val === "string" ||
          typeof val === "number" ||
          typeof val === "boolean"
        ) {
          str = val.toString();
        } else {
          try {
            str = JSON.stringify(val);
          } catch {
            str = String(val);
          }
        }
        const length = str.length;
        objectMaxLength[i] = Math.max(objectMaxLength[i] || 10, length);
      });
    });

    worksheet["!cols"] = objectMaxLength.map((width) => ({ wch: width + 5 }));

    // Add header styles
    const headerCells = Object.keys(data[0]);
    headerCells.forEach((key, index) => {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: index });
      if (
        worksheet[cellAddress] &&
        typeof worksheet[cellAddress] === "object"
      ) {
        worksheet[cellAddress].s = {
          fill: { fgColor: { rgb: "FFD700" } },
          font: { bold: true, color: { rgb: "000000" } },
          alignment: { horizontal: "center", vertical: "center" },
        };
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
      cellStyles: true,
    });

    const blob = new Blob([excelBuffer], {
      type: "application/octet-stream",
    });
    saveAs(blob, `${fileName}.xlsx`);
  } catch (error) {
    console.error("Export to Excel failed:", error);
    throw error; // Rethrow so callers can handle if needed
  }
};
