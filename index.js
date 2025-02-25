import { Builder, By, until, Key } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import { readExcel, writeExcel } from './excel.js'; // Импортируем функции для работы с Excel

const filePath = 'data/products.xlsx'; // Путь к файлу Excel

async function setupDriver() {
  console.log('Настройка драйвера...');
  const options = new chrome.Options();
  options.addArguments('--disable-blink-features=AutomationControlled');
  options.addArguments('--window-size=800,800');
  const driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build();
  console.log('Драйвер настроен.');
  return driver;
}

async function acceptCookies(driver) {
  try {
    console.log('Ожидание кнопки для принятия cookies...');
    const cookiesButton = await driver.wait(
      until.elementLocated(By.css('.cookies__btn')),
      3000
    );
    console.log('Нажимаем кнопку для принятия cookies...');
    await cookiesButton.click();
    console.log('Cookies приняты.');
    await driver.sleep(500);
  } catch (e) {
    console.log('Cookies уже приняты или кнопка отсутствует.');
  }
}

async function parseData(driver, productName) {
  try {
    console.log(`🔍 Начинаем парсинг данных для товара: ${productName}`);
    await driver.get('https://www.wildberries.ru/');
    console.log('✅ Открыта главная страница Wildberries.');
    
    await acceptCookies(driver);

    console.log(`🔎 Ищем поле поиска...`);
    const searchInput = await driver.findElement(By.css('.search-catalog__input'));

    await driver.sleep(1000); // Задержка перед вводом

    await searchInput.sendKeys(productName);
    console.log(`✅ Введено название товара: ${productName}`);

    console.log('⏎ Нажимаем Enter для поиска...');
    await searchInput.sendKeys(Key.ENTER);

    console.log('⏳ Ожидаем загрузку результатов поиска...');
    await driver.wait(until.elementLocated(By.className('product-card__link')), 10000);
    await driver.sleep(1000);

    console.log('🔗 Переходим по первой ссылке товара...');
    const firstProductLink = await driver.findElement(By.css('.product-card__link')).getAttribute('href');
    await driver.get(firstProductLink);

    console.log('⏳ Ожидаем загрузку страницы товара...');
    await driver.wait(until.elementLocated(By.className('seller-info__name')), 10000);
    await driver.sleep(1000);

    console.log('🔍 Ищем ссылку на продавца...');
    const sellerLinks = await driver.findElements(By.css('a[href*="/seller/"]'));

    let sellerId = null;
    for (let sellerLinkElement of sellerLinks) {
      const sellerLink = await sellerLinkElement.getAttribute('href');
      const sellerIdMatch = sellerLink.match(/\/seller\/(\d+)/);
      if (sellerIdMatch) {
        sellerId = sellerIdMatch[1];
        break;
      }
    }

    if (!sellerId) {
      console.log('❌ Не удалось найти ID продавца.');
      return null;
    }

    const sellerLink = `https://www.wildberries.ru/seller/${sellerId}`;
    console.log(`✅ Переходим по ссылке продавца: ${sellerLink}`);
    await driver.get(sellerLink);

    console.log('⏳ Ожидаем загрузку страницы продавца...');
    await driver.wait(until.elementLocated(By.css('.seller-details__parameter-value--delivered')), 10000);
    await driver.sleep(1000);

    console.log('📊 Парсим данные с страницы продавца...');
    const soldProducts = await driver.findElement(By.css('.seller-details__parameter-value--delivered')).getText();
    const onWBdate = await driver.findElement(By.css('.seller-details__parameter-value--time')).getText();
    const sellerRate = await driver.findElement(By.css('.address-rate-mini')).getText();
    const sellerReviews = await driver.findElement(By.css('.seller-details__review')).getText();

    console.log('🧐 Парсим ИНН и название фирмы...');
    await driver.findElement(By.css('.seller-details__tip-info')).click();
    await driver.wait(until.elementLocated(By.css('.tooltip__content')), 10000);
    await driver.sleep(1000);
    const tooltipContent = await driver.findElement(By.css('.tooltip__content')).getText();

    console.log('🧐 Содержимое tooltipContent:', tooltipContent); // Логируем текст всплывающего окна

    console.log('🧐 Содержимое tooltipContent:', tooltipContent); // Логируем текст всплывающего окна

    const lines = tooltipContent.split('\n').map(line => line.trim()); // Разбиваем текст по строкам и убираем лишние пробелы
    
    const firmName = lines.length > 0 ? lines[0] : null; // Первая строка — название фирмы
    const firmAddress = lines.length > 1 ? lines[1] : null; // Вторая строка — адрес
    
    // 🔹 Поиск ИНН
    const innMatch = tooltipContent.match(/ИНН:\s*(\d+)/);
    const INN = innMatch ? innMatch[1] : null;
    
    console.log('✅ Найдено название фирмы:', firmName);
    console.log('✅ Найден адрес:', firmAddress);
    console.log('✅ Найден ИНН:', INN);
    
    
    const firm_name = firmName ? firmName : null;

    console.log('📂 Получаем категории товара...');
    const categories = [];
    const categoryLinks = await driver.findElements(By.css('.catalog-category__link.j-menu-item'));

    for (let link of categoryLinks) {
      const category = await link.getText();
      categories.push(category);
    }

    const result = {
      productName,
      categories: categories.join(', '),
      sold_products: soldProducts.replace(/\s+/g, ''),
      onWBdate,
      rate: sellerRate,
      reviews_count: sellerReviews.replace(/\D/g, ''),
      INN,
      firm_name
    };

    console.log('📥 Данные, которые будут записаны в Excel:');
    console.table(result);

    return result;
  } catch (error) {
    console.error(`❌ Ошибка при обработке товара ${productName}:`, error);
    return null;
  }
}

async function process() {
  console.log('🚀 Запуск процесса...');
  const driver = await setupDriver();
  const products = readExcel(filePath);

  for (let productName of products) {
    const data = await parseData(driver, productName);
    if (data) {
      console.log(`✅ Данные для товара "${productName}" собраны. Записываем в Excel...`);
      writeExcel(filePath, [data]);
    } else {
      console.log(`❌ Не удалось собрать данные для товара "${productName}".`);
    }
  }

  console.log('🏁 Завершение процесса.');
  await driver.quit();
}

process().catch(console.error);
