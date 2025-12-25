// scrape-appstore.js
import puppeteer from "puppeteer";
import fs from "fs";
import https from "https";
import path from "path";

// Simple download function
const download = (url, filepath) =>
  new Promise((resolve, reject) => {
    https.get(url, (res) => {
      res.pipe(fs.createWriteStream(filepath))
        .on("finish", resolve)
        .on("error", reject);
    });
  });

async function scrapeAppStore(appUrl) {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  console.log("Loading App Store page...");
  await page.goto(appUrl, { waitUntil: "networkidle2" });

  // Wait for screenshot container
  await page.waitForSelector("ul.shelf-grid__list", { timeout: 10000 }).catch(() => {
    console.log("No screenshots found. Sometimes apps load screenshots via region-specific JS.");
    return [];
  });

  console.log("Extracting screenshots...");

  const images = await page.$$eval(
    "ul.shelf-grid__list li picture source",
    (sources) => {
      return sources.map(src => {
        // srcset contains multiple sizes, take the last (largest)
        const urls = src.srcset.split(",");
        const largest = urls[urls.length - 1].trim().split(" ")[0];
        return largest;
      });
    }
  );

  if (!images || images.length === 0) {
    console.log("No screenshots found.");
    await browser.close();
    return;
  }

  console.log(`Found screenshots: ${images.length}`);

  // Create folder
  const folder = path.join(process.cwd(), "screenshots");
  if (!fs.existsSync(folder)) fs.mkdirSync(folder);

  // Download images
  for (let i = 0; i < images.length; i++) {
    const filepath = path.join(folder, `appstore_${i}.jpg`);
    console.log(`Downloading screenshot ${i + 1}`);
    await download(images[i], filepath);
  }

  await browser.close();
  console.log("Done!");
}

// Get URL from command line
const appUrl = process.argv[2];
if (!appUrl) {
  console.log("Usage: node scrape-appstore.js <AppStore URL>");
  process.exit(1);
}

scrapeAppStore(appUrl);
