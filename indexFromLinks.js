import { setupDriver, parseData } from './parserFromLink.js';
import { readExcel, writeExcel } from './excelFromLinks.js';

const filePath = 'data/links.xlsx';
// console.log(readExcel(filePath))
async function process() {
  console.log('🚀 Запуск процесса...');
  const driver = await setupDriver();
  const products = readExcel(filePath);

  for (let productName of products) {
    const data = await parseData(driver, productName);
    if (data) {
      console.log(`✅ Данные для товара "${JSON.stringify(productName)}" собраны. Записываем в Excel...`);
      writeExcel(filePath, [data]);
    } else {
      console.log(`❌ Не удалось собрать данные для товара "${JSON.stringify(productName)}".`);
    }
  }

  console.log('🏁 Завершение процесса.');
  await driver.quit();
}

process().catch(console.error);
