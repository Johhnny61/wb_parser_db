import xlsx from 'xlsx';
import fs from 'fs';

/**
 * Читает данные из Excel-файла, игнорируя первую строку (заголовки).
 * @param {string} filePath - Путь к файлу Excel.
 * @returns {Object[]} - Массив объектов с данными и их строками.
 */
export function readExcel(filePath) {
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Файл ${filePath} не найден.`);
      return [];
    }
  
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0]; // Берем первый лист
    const sheet = workbook.Sheets[sheetName];
  
    // Читаем все данные в виде массива массивов
    const data = xlsx.utils.sheet_to_json(sheet, { header: 1, range: 1 });
  
    // Возвращаем данные и их строки
    return data.map((row, index) => ({
      productName: row[0],
      rowIndex: index + 2  // Строки в Excel начинаются с 1, а индексы в массиве — с 0
    })).filter(item => typeof item.productName === 'string' && item.productName.trim().length > 0);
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
  
    // Проверка, что data является массивом
    if (!Array.isArray(data)) {
      console.error('❌ data не является массивом!');
      return;
    }
  
    // Записываем данные в соответствующие строки
    data.forEach((row) => {
      // Извлекаем rowIndex и остальные данные
      const { rowIndex, ...rowData } = row;
  
      // Строка, которую нужно записать (в виде массива значений)
      let newRow = Object.values(rowData);
  
      // Строки в массиве данных начинаются с индекса 0, но в Excel с 1
      const excelRowIndex = rowIndex - 1; // Приводим индекс к нужному формату
  
      // Создаем пустой массив для строки, если она не существует
      if (!existingData[excelRowIndex]) {
        existingData[excelRowIndex] = [];
      }
  
      // Записываем данные начиная с 10-го столбца (индекс 9)
      newRow.forEach((item, index) => {
        existingData[excelRowIndex][11 + index] = item; // Записываем в столбцы начиная с 10-го
      });
    });
  
    // Создаем новый лист и записываем обновленные данные
    const newSheet = xlsx.utils.aoa_to_sheet(existingData);
    workbook.Sheets[sheetName] = newSheet; // Обновляем текущий лист
  
    // Записываем файл
    xlsx.writeFile(workbook, filePath);
    console.log(`✅ Данные успешно записаны в ${filePath}`);
  }