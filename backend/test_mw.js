const { chromium } = require('playwright');
async function test() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('https://www.marketwatch.com/investing/fund/spy');
  const price = await page.innerText('bg-quote.value');
  const change = await page.innerText('span.change--percent');
  console.log({ price, change });
  await browser.close();
}
test();
