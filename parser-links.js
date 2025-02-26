import { Builder, By, until, Key } from 'selenium-webdriver';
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
      console.log(`✅ Переходим по ссылке продавца: ${sellerLink}`);
      await driver.get(sellerLink);
  
      console.log('⏳ Ожидаем загрузку страницы продавца...');
      await driver.wait(until.elementLocated(By.css('.seller-details__parameter-value--delivered')), 10000);
      await driver.sleep(1000);
  
      console.log('📊 Парсим данные с страницы продавца...');
      const soldProducts = await driver.findElement(By.css('.seller-details__parameter-value--delivered')).getText();
      const onWBdateRaw = await driver.findElement(By.css('.seller-details__parameter-value--time')).getText();
      const sellerRate = await driver.findElement(By.css('.address-rate-mini')).getText();
      const sellerReviews = await driver.findElement(By.css('.seller-details__review')).getText();
  
      // Преобразуем onWBdateRaw в дату регистрации
      const onWBdate = parseRegistrationDate(onWBdateRaw);
      console.log('📅 Дата регистрации продавца:', onWBdate);
  
      console.log('🧐 Парсим ИНН и название фирмы...');
      await driver.findElement(By.css('.seller-details__tip-info')).click();
      await driver.wait(until.elementLocated(By.css('.tooltip__content')), 10000);
      await driver.sleep(500);
      const tooltipContent = await driver.findElement(By.css('.tooltip__content')).getText();
  
      console.log('🧐 Содержимое tooltipContent:', tooltipContent);
  
      const lines = tooltipContent.split('\n').map(line => line.trim());
      const firmName = lines.length > 0 ? lines[0] : null;
      const firmAddress = lines.length > 1 ? lines[1] : null;
  
      const innMatch = tooltipContent.match(/ИНН:\s*(\d+)/);
      const INN = innMatch ? innMatch[1] : null;
  
      console.log('✅ Найдено название фирмы:', firmName);
      console.log('✅ Найден адрес:', firmAddress);
      console.log('✅ Найден ИНН:', INN);
  
      const firm_name = firmName ? firmName : null;
  
      // Закрываем окно с данными фирмы
      console.log('🔒 Закрываем окно с данными фирмы...');
      const closeButton = await driver.wait(
        until.elementLocated(By.xpath('//button[text()="Закрыть"]')),
        10000
      );
      await driver.wait(until.elementIsVisible(closeButton), 10000);
      await closeButton.click();
      await driver.sleep(1000);
  
      // Список допустимых подкатегорий
      const allowedSubCategories = new Set([
        'аксессуары', 'белье', 'боди', 'ползунки', 'брюки', 'шорты', 'верхняя одежда', 'жакеты', 'болеро',
        'комбинезоны', 'полукомбинезоны', 'конверты', 'спальные мешки', 'костюмы', 'комплекты', 'кофточки',
        'джемперы', 'одежда для дома', 'одежда для крещения', 'одежда на выписку', 'пинетки', 'платья',
        'юбки', 'распашонки', 'футболки', 'топы', 'халаты', 'пижамы', 'водолазки', 'кардиганы', 'джинсы',
        'жилеты', 'карнавальные костюмы', 'лонгсливы', 'пиджаки', 'плавки', 'бордшорты', 'рубашки',
        'свитшоты', 'толстовки', 'фартуки', 'майки', 'худи', 'блузки', 'джеггинсы', 'купальные костюмы',
        'сорочки', 'сарафаны', 'туники', 'поло', 'бандажи', 'бесшовное', 'корсеты', 'бюстгальтеры',
        'бюстье', 'колготки', 'чулки', 'комбинации', 'неглиже', 'белья', 'корректирующее', 'термобелье', 'трусы'
      ]);
  
      console.log('📂 Получаем категории и подкатегории...');
      const categories = {};
  
      // Получаем все категории
      const categoryLinks = await driver.findElements(By.css('.catalog-category__link.j-menu-item'));
  
// Перебираем категории
for (let i = 0; i < categoryLinks.length; i++) {
    try {
      const categoryElements = await driver.findElements(By.css('.catalog-category__link.j-menu-item'));
      const category = await categoryElements[i].getText();
  
      console.log(`✅ Найдена категория: ${category}`);
      categories[category] = [];
  
      // Прокручиваем категорию в центр экрана
      const categoryElement = categoryElements[i];
      await driver.executeScript('arguments[0].scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });', categoryElement);
      await driver.sleep(1000); // Ждем, чтобы категория оказалась в центре
  
      // Кликаем на категорию
      await categoryElement.click();
      await driver.sleep(1500); // Ждем подкатегории
  
      // Собираем подкатегории
      const subCategoryElements = await driver.findElements(By.css('.catalog-category__link.j-menu-item'));
  
      for (let j = 1; j < subCategoryElements.length; j++) { // Начинаем с 1, чтобы пропустить первую (бренд)
        const subCategoryName = (await subCategoryElements[j].getText()).toLowerCase(); // Приводим к нижнему регистру
  
        // Проверяем, есть ли подкатегория в списке допустимых
        if (allowedSubCategories.has(subCategoryName)) {
          categories[category].push(subCategoryName);
        }
      }
  
      // Если в категории нет ни одной допустимой подкатегории, удаляем её из результата
      if (categories[category].length === 0) {
        delete categories[category];
        console.log(`❌ Категория "${category}" не содержит допустимых подкатегорий и будет пропущена.`);
      } else {
        console.log(`🔹 Подкатегории для "${category}":`, categories[category]);
      }
  
      // Возвращаемся назад
      await driver.navigate().back();
      await driver.sleep(1500);
    } catch (error) {
      console.error(`❌ Ошибка при обработке категории:`, error);
      console.log(`⏩ Пропускаем категорию и продолжаем работу...`);
    }
  }
  
      // Итоговая строка подкатегорий в формате JSON
      const subCategoriesJSON = JSON.stringify(categories);
  
      console.log('📂 Категории и подкатегории JSON:', subCategoriesJSON);
  
      // Результат для записи
      const result = {
        categories: subCategoriesJSON,
        sold_products: soldProducts.replace(/\s+/g, ''),
        onWBdate, // Используем отформатированную дату
        rate: sellerRate,
        reviews_count: sellerReviews.replace(/\D/g, ''),
        INN,
        firm_name: firmName,
        rowIndex,  // сохраняем номер строки
        productName,
        sellerLink
      };
  
      console.log('📥 Итоговые данные:');
      console.table(result);
  
      return result;
    } catch (error) {
      console.error(`❌ Ошибка при обработке товара ${data.productName}:`, error);
      return null;
    }
  }

  // Функция для преобразования строки в дату регистрации
function parseRegistrationDate(dateString) {
    const currentDate = new Date(); // Текущая дата
    let years = 0;
    let months = 0;
  
    // Разбираем строку на годы и месяцы
    const yearMatch = dateString.match(/(\d+)\s*(год|лет|года)/);
    const monthMatch = dateString.match(/(\d+)\s*мес/);
  
    if (yearMatch) {
      years = parseInt(yearMatch[1], 10);
    }
    if (monthMatch) {
      months = parseInt(monthMatch[1], 10);
    }
  
    // Вычисляем дату регистрации
    const registrationDate = new Date(currentDate);
    registrationDate.setFullYear(currentDate.getFullYear() - years);
    registrationDate.setMonth(currentDate.getMonth() - months);
  
    // Форматируем дату в формат YYYY-MM-DD
    const year = registrationDate.getFullYear();
    const month = String(registrationDate.getMonth() + 1).padStart(2, '0');
    const day = String(registrationDate.getDate()).padStart(2, '0');
  
    return `${year}-${month}-${day}`;
  }