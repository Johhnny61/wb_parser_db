import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import pg from 'pg';
import path from 'path';

const driverPath = path.resolve('node_modules', '.bin', 'chromedriver');

// Подключение к базе данных
const db = new pg.Client({
  user: "postgres",
  host: "turntable.proxy.rlwy.net",
  database: "railway",
  password: "nRnWzcxfoSvnOHcZjXymVTSslFieWlFC",
  port: 31377,
});

await db.connect();

async function setupDriver() {
  const options = new chrome.Options();
  options.addArguments('--disable-blink-features=AutomationControlled');
  options.addArguments('--blink-settings=imagesEnabled=false');
  options.addArguments('--window-size=1200,800');
  return new Builder().forBrowser('chrome').setChromeOptions(options).build();
}

async function acceptCookies(driver) {
  try {
    const cookiesButton = await driver.wait(
      until.elementLocated(By.css('.cookies__btn')),
      3000 // Тайм-аут 3 секунды
    );
    await cookiesButton.click();
    console.log('Cookies приняты.');
    await driver.sleep(500);
  } catch (e) {
    console.log('Cookies уже приняты или кнопка отсутствует.');
  }
}

async function parseData(driver, productName) {
  try {
    // Шаг 1: Открываем сайт Wildberries
    await driver.get('https://www.wildberries.ru/');
    await acceptCookies(driver);

    // Шаг 2: Ищем товар
    await driver.findElement(By.id('searchInput')).sendKeys(productName);
    await driver.findElement(By.id('searchInput')).submit();

    // Ожидаем загрузки результатов поиска
    await driver.wait(until.elementLocated(By.className('product-card__link')), 10000);

    // Шаг 3: Переходим по первой ссылке товара
    const firstProductLink = await driver.findElement(By.css('.product-card__link')).getAttribute('href');
    await driver.get(firstProductLink);

    // Ожидаем полной загрузки страницы товара
    await driver.wait(until.elementLocated(By.className('seller-info__name')), 10000);

    // Шаг 4: Переходим на страницу продавца
    const sellerLink = await driver.findElement(By.css('.seller-info__name')).getAttribute('href');
    await driver.get(`https://www.wildberries.ru${sellerLink}`);

    // Ожидаем полной загрузки страницы продавца
    await driver.wait(until.elementLocated(By.css('.seller-details__parameter-value--delivered')), 10000);

    // Шаг 5: Парсим данные с страницы продавца
    const soldProducts = await driver.findElement(By.css('.seller-details__parameter-value--delivered')).getText();
    const onWBdate = await driver.findElement(By.css('.seller-details__parameter-value--time')).getText();
    const sellerRate = await driver.findElement(By.css('.address-rate-mini')).getText();
    const sellerReviews = await driver.findElement(By.css('.seller-details__review')).getText();

    // Шаг 6: Парсим ИНН и название фирмы
    await driver.findElement(By.css('.seller-details__tip-info')).click();
    await driver.wait(until.elementLocated(By.css('.tooltip__content')), 10000); // Ждем появления информации о фирме

    const tooltipContent = await driver.findElement(By.css('.tooltip__content')).getText();
    const innMatch = tooltipContent.match(/ИНН:\s*(\d+)/);
    const firmName = tooltipContent.match(/Общество с ограниченной ответственностью\s*([\w\s]+)/);

    const INN = innMatch ? innMatch[1] : null;
    const firmNameParsed = firmName ? firmName[1] : null;

    // Шаг 7: Получаем категории
    const categories = [];
    const categoryLinks = await driver.findElements(By.css('.catalog-category__link.j-menu-item'));

    for (let link of categoryLinks) {
      const category = await link.getText();
      categories.push(category);
    }

    // Возвращаем собранные данные
    return {
      productName,
      soldProducts: soldProducts.replace(/\s+/g, ''), // Убираем пробелы
      onWBdate,
      sellerRate,
      sellerReviews: sellerReviews.replace(/\s+/g, ''),
      INN,
      firmName: firmNameParsed,
      categories
    };
  } catch (error) {
    console.error('Ошибка при обработке страницы:', error);
    return { unavailable: true, categories: [] };
  }
}

async function processDatabase() {
  const driver = await setupDriver();
  try {
    let seller;
    while (true) {
      // Получаем одного продавца с null статусом
      seller = await Sellers.getNullStatusSeller();
      if (!seller) {
        console.log('Нет продавцов для проверки');
        break;
      }

      const { seller_id, wb_link } = seller;
      console.log(`Проверяем продавца: ${wb_link}`);
      const { unavailable, categories } = await parseData(driver, wb_link);

      if (unavailable || categories.length < 0) {
        console.log(`Товары не найдены для продавца или нет категорий: ${wb_link}`);
      }

      const status = !unavailable;
      console.log(categories.length > 0 ? categories.join(', ') : null);
      await Sellers.updateSellerData(seller_id, status, categories.length > 0 ? categories.join(', ') : '');
      console.log(`Обновлены категории и статус для: ${seller_id}`);
    }
  } catch (error) {
    console.error('Ошибка:', error);
  } finally {
    await driver.quit();
    await db.end();
  }
}

processDatabase().catch(console.error);
