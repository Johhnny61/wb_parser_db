import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';

export async function setupDriver() {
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
    const cookiesButton = await driver.wait(until.elementLocated(By.css('.cookies__btn')), 3000);
    console.log('Нажимаем кнопку для принятия cookies...');
    await cookiesButton.click();
    console.log('Cookies приняты.');
    await driver.sleep(500);
  } catch (e) {
    console.log('Cookies уже приняты или кнопка отсутствует.');
  }
}

export async function parseData(driver, data) {
  try {
    const { productName, rowIndex } = data; // получаем значения из data
    console.log(`🔍 Начинаем парсинг данных для товара: ${productName}`);
    const searchUrl = `https://www.wildberries.ru/catalog/0/search.aspx?search=${encodeURIComponent(productName)}`;
    await driver.get(searchUrl);  // Переходим на страницу поиска с параметром

    console.log('✅ Открыта страница поиска с товаром:', productName);

    await acceptCookies(driver);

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
    console.log(`✅ Найдена ссылка на продавца: ${sellerLink}`);

    // Возвращаем только ссылку на продавца
    return { sellerLink, rowIndex };
  } catch (error) {
    console.error(`❌ Ошибка при обработке товара ${data.productName}:`, error);
    return null;
  }
}