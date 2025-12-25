import puppeteer from "puppeteer";
import fs from "fs";
import https from "https";

const download = (url, path) =>
  new Promise((resolve, reject) => {
    https.get(url, (res) => {
      res.pipe(fs.createWriteStream(path))
        .on("finish", resolve)
        .on("error", reject);
    });
  });

async function scrapePlayStore(appId) {
  const url = `https://play.google.com/store/apps/details?id=${appId}`;

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  console.log("Loading app page...");
  await page.goto(url, { waitUntil: "networkidle2" });

  console.log("Extracting images...");

  const images = await page.$$eval("img", (imgs) =>
    imgs
      .map((i) => i.src)
      .filter((src) => src.includes("play-lh.googleusercontent.com"))
  );

  console.log("Found screenshots:", images.length);

  if (!fs.existsSync("screenshots"))
    fs.mkdirSync("screenshots");

  for (let i = 0; i < images.length; i++) {
    const filepath = `screenshots/${appId}_${i}.jpg`;
    console.log(`Downloading screenshot ${i + 1}`);
    await download(images[i], filepath);
  }

  await browser.close();
  console.log("Done!");
}

const appId = process.argv[2];
if (!appId) {
  console.log("Usage: node scrape-playstore.js <appId>");
  process.exit(1);
}

scrapePlayStore(appId);
