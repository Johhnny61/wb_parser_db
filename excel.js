import XLSX from 'xlsx';
import fs from 'fs';

/**
 * Чтение данных из Excel-файла (только из столбца A начиная с 2 строки)
 * @param {string} filePath - Путь к файлу
 * @returns {Array} - Массив значений из столбца A
 */
export const readExcel = (filePath) => {
  const file = fs.readFileSync(filePath);
  const workbook = XLSX.read(file, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0]; // Предположим, что данные на первом листе
  const worksheet = workbook.Sheets[sheetName];
  
  // Получаем все данные с первой строки и дальше, только столбец A
  const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 }); // `header: 1` для получения всех строк
  const columnA = data.slice(1).map(row => row[0]); // Получаем только данные из столбца A (начиная со второй строки)
  
  return columnA;
};

/**
 * Запись данных в Excel-файл (начиная с колонки J, первая строка - заголовки)
 * @param {string} filePath - Путь к файлу
 * @param {Array} data - Данные для записи
 */
export const writeExcel = (filePath, data) => {
  const file = fs.readFileSync(filePath);
  const workbook = XLSX.read(file, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  // Записываем заголовки в строку 1, начиная с колонки J
  const headers = ['Категории', 'Продано', 'Рейтинг', 'Отзывы', 'ИНН', 'Юр. лицо'];  // Пример заголовков
  headers.forEach((header, index) => {
    worksheet[XLSX.utils.encode_cell({ r: 0, c: 9 + index })] = { v: header }; // Записываем заголовки с колонки J
  });

  // Добавляем данные в столбцы начиная с J, начиная с 2 строки
  data.forEach((item, rowIndex) => {
    worksheet[XLSX.utils.encode_cell({ r: rowIndex + 1, c: 9 })] = { v: item.categories }; // Категории
    worksheet[XLSX.utils.encode_cell({ r: rowIndex + 1, c: 10 })] = { v: item.sold_products }; // Продано
    worksheet[XLSX.utils.encode_cell({ r: rowIndex + 1, c: 11 })] = { v: item.rate }; // Рейтинг
    worksheet[XLSX.utils.encode_cell({ r: rowIndex + 1, c: 12 })] = { v: item.reviews_count }; // Отзывы
    worksheet[XLSX.utils.encode_cell({ r: rowIndex + 1, c: 13 })] = { v: item.INN }; // ИНН
    worksheet[XLSX.utils.encode_cell({ r: rowIndex + 1, c: 14 })] = { v: item.firm_name }; // Юр. лицо
  });

  // Сохраняем файл
  XLSX.writeFile(workbook, filePath);
};
