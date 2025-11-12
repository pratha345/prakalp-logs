import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export const exportToExcel = (data, fileName) => {
  const worksheet = XLSX.utils.json_to_sheet(data);

  // ✅ Auto-adjust column widths based on longest content in each column
  const objectMaxLength = [];
  data.forEach((row) => {
    Object.values(row).forEach((val, i) => {
      const length = val ? val.toString().length : 10;
      objectMaxLength[i] = Math.max(objectMaxLength[i] || 10, length);
    });
  });

  worksheet["!cols"] = objectMaxLength.map((width) => ({ wch: width + 5 })); // +5 for padding

  // ✅ Add header styles
  const headerCells = Object.keys(data[0]);
  headerCells.forEach((key, index) => {
    const cellAddress = XLSX.utils.encode_cell({ r: 0, c: index }); // Row 0
    if (worksheet[cellAddress]) {
      worksheet[cellAddress].s = {
        fill: { fgColor: { rgb: "FFD700" } }, // gold background
        font: { bold: true, color: { rgb: "000000" } }, // black bold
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
};
