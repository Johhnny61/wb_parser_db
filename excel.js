import xlsx from 'xlsx';
import fs from 'fs';

/**
 * Читает данные из Excel-файла, игнорируя первую строку (заголовки).
 * @param {string} filePath - Путь к файлу Excel.
 * @returns {string[]} - Массив названий товаров.
 */
export function readExcel(filePath) {
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Файл ${filePath} не найден.`);
    return [];
  }

  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0]; // Берем первый лист
  const sheet = workbook.Sheets[sheetName];

  const data = xlsx.utils.sheet_to_json(sheet, { header: 1, range: 1 }).flat(); // Пропускаем первую строку (range: 1)
  return data.filter((item) => typeof item === 'string' && item.trim().length > 0); // Фильтруем пустые строки
}

/**
 * Записывает данные в Excel, начиная с 10-го столбца (J) в той же строке, где были изначальные данные.
 * Изменения касаются только столбцов начиная с 10-го, остальные остаются неизменными.
 * @param {string} filePath - Путь к файлу Excel.
 * @param {Object[]} data - Массив объектов с данными.
 */
export function writeExcel(filePath, data) {
  if (!fs.existsSync(filePath)) {
    console.error(`❌ Файл ${filePath} не найден.`);
    return;
  }

  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0]; // Берем первый лист
  const sheet = workbook.Sheets[sheetName];

  // Преобразуем лист в массив строк
  let existingData = xlsx.utils.sheet_to_json(sheet, { header: 1 });

  // Для каждой строки данных начинаем запись с 10-го столбца (индекс 9)
  data.forEach((row, rowIndex) => {
    // Строка, которую нужно записать
    let newRow = existingData[rowIndex + 1] || []; // Берем существующую строку или создаем новую, если она не существует

    // Заполняем только столбцы начиная с 10-го
    const dataValues = Array.isArray(row) ? row : Object.values(row);
    
    dataValues.forEach((item, index) => {
      // Добавляем данные в соответствующие столбцы, начиная с 10-го
      newRow[9 + index] = item;
    });

    // Записываем обновленную строку
    existingData[rowIndex + 1] = newRow;
  });

  // Создаем новый лист и записываем обновленные данные
  const newSheet = xlsx.utils.aoa_to_sheet(existingData);
  workbook.Sheets[sheetName] = newSheet; // Обновляем текущий лист

  // Записываем файл
  xlsx.writeFile(workbook, filePath);
  console.log(`✅ Данные успешно записаны в ${filePath}`);
}
