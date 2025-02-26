export function findFirstEmpty(filePath, rowNumber) {
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Файл ${filePath} не знайдено.`);
      return null;
    }
  
    const workbook = xlsx.readFile(filePath);
    if (!workbook.SheetNames.length) {
      console.error('❌ Файл не містить листів.');
      return null;
    }
  
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
  
    const rawData = xlsx.utils.sheet_to_json(sheet, { header: 1, range: 1 });
  
    // Перебираємо всі рядки, шукаючи перший з порожньою колонкою "O"
    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      if (!row[rowNumber] || row[rowNumber].toString().trim() === '') { // Колонка "O" (індекс 14)
        return { index: i + 1, row };
      }
    }
  
    return null;
  }

  // Get row by nuber
export function readExcelRow(filePath, rowIndex) {
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Файл ${filePath} не знайдено.`);
      return null;
    }
  
    const workbook = xlsx.readFile(filePath);
    if (!workbook.SheetNames.length) {
      console.error('❌ Файл не містить листів.');
      return null;
    }
  
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
  
    const rawData = xlsx.utils.sheet_to_json(sheet, { header: 1, range: 1 });
  
    if (rowIndex < 0 || rowIndex >= rawData.length) {
      console.error(`❌ Рядок ${rowIndex} виходить за межі.`);
      return null;
    }
  
    return {index: rowIndex, row: rawData[rowIndex]}; // Повертає масив значень конкретного рядка
  }