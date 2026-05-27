import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { chromium } from "@playwright/test";

const url = process.env.SMOKE_URL ?? "http://localhost:3000";
const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const artifactsDir = join(process.cwd(), ".next", "smoke");

mkdirSync(artifactsDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: existsSync(chromePath) ? chromePath : undefined,
  args: ["--disable-dev-shm-usage"],
});

const viewports = [
  { name: "desktop", width: 1440, height: 980 },
  { name: "mobile", width: 390, height: 844, isMobile: true, hasTouch: true },
];

try {
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport });
    const browserErrors = [];
    page.on("console", (message) => {
      if (message.type() === "error") {
        browserErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => {
      browserErrors.push(error.message);
    });

    await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
    await page.locator("canvas").first().waitFor({ timeout: 10_000 });
    await page.mouse.move(viewport.width * 0.25, viewport.height * 0.35);
    await page.waitForTimeout(450);
    await page.mouse.move(viewport.width * 0.72, viewport.height * 0.52);
    await page.waitForTimeout(900);

    const layout = await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      const dropField = document.querySelector(".drop-field");
      const body = document.body;
      const root = document.documentElement;

      return {
        title: document.querySelector("h1")?.textContent ?? "",
        canvas: canvas
          ? {
              width: canvas.getBoundingClientRect().width,
              height: canvas.getBoundingClientRect().height,
            }
          : null,
        dropField: dropField
          ? {
              width: dropField.getBoundingClientRect().width,
              height: dropField.getBoundingClientRect().height,
            }
          : null,
        horizontalOverflow: body.scrollWidth > root.clientWidth + 2,
      };
    });

    assert(layout.title.includes("Lumora Convert"), `${viewport.name}: missing hero title`);
    assert(layout.canvas && layout.canvas.width > 300 && layout.canvas.height > 300, `${viewport.name}: canvas is not visible`);
    assert(layout.dropField && layout.dropField.width > 280 && layout.dropField.height > 300, `${viewport.name}: drop field is not visible`);
    assert(!layout.horizontalOverflow, `${viewport.name}: horizontal overflow detected`);
    assert(browserErrors.length === 0, `${viewport.name}: browser errors detected\n${browserErrors.join("\n\n")}`);

    const screenshotPath = join(artifactsDir, `${viewport.name}.png`);
    const screenshot = await page.screenshot({ path: screenshotPath, fullPage: false });
    const png = decodePng(screenshot);
    const stats = samplePixels(png, viewport.width, viewport.height);

    assert(stats.averageLuminance > 7, `${viewport.name}: screenshot is too dark or blank`);
    assert(stats.colorVariance > 4, `${viewport.name}: canvas and UI have insufficient color variance`);
    assert(stats.alphaCoverage > 0.98, `${viewport.name}: screenshot alpha coverage is incomplete`);

    await page.close();
    console.log(`${viewport.name}: ok`, {
      averageLuminance: Number(stats.averageLuminance.toFixed(2)),
      colorVariance: Number(stats.colorVariance.toFixed(2)),
      screenshot: screenshotPath,
    });
  }
} finally {
  await browser.close();
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function decodePng(buffer) {
  const signature = buffer.subarray(0, 8).toString("hex");
  assert(signature === "89504e470d0a1a0a", "Screenshot is not a PNG.");

  let offset = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString("ascii");
    const data = buffer.subarray(offset + 8, offset + 8 + length);

    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const bitDepth = data[8];
      colorType = data[9];
      assert(bitDepth === 8, "Only 8-bit PNG screenshots are supported.");
      assert(colorType === 2 || colorType === 6, "Only RGB/RGBA PNG screenshots are supported.");
    }

    if (type === "IDAT") {
      idat.push(data);
    }

    if (type === "IEND") {
      break;
    }

    offset += 12 + length;
  }

  const channels = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * channels);
  let rawOffset = 0;

  for (let y = 0; y < height; y += 1) {
    const filter = raw[rawOffset];
    rawOffset += 1;
    const line = raw.subarray(rawOffset, rawOffset + stride);
    rawOffset += stride;
    const previous = y === 0 ? undefined : pixels.subarray((y - 1) * stride, y * stride);
    const target = pixels.subarray(y * stride, (y + 1) * stride);

    unfilterLine(filter, line, previous, target, channels);
  }

  return { width, height, channels, pixels };
}

function unfilterLine(filter, line, previous, target, channels) {
  for (let index = 0; index < line.length; index += 1) {
    const left = index >= channels ? target[index - channels] : 0;
    const up = previous ? previous[index] : 0;
    const upLeft = previous && index >= channels ? previous[index - channels] : 0;

    if (filter === 0) {
      target[index] = line[index];
    } else if (filter === 1) {
      target[index] = (line[index] + left) & 255;
    } else if (filter === 2) {
      target[index] = (line[index] + up) & 255;
    } else if (filter === 3) {
      target[index] = (line[index] + Math.floor((left + up) / 2)) & 255;
    } else if (filter === 4) {
      target[index] = (line[index] + paeth(left, up, upLeft)) & 255;
    } else {
      throw new Error(`Unsupported PNG filter ${filter}.`);
    }
  }
}

function paeth(left, up, upLeft) {
  const p = left + up - upLeft;
  const pa = Math.abs(p - left);
  const pb = Math.abs(p - up);
  const pc = Math.abs(p - upLeft);

  if (pa <= pb && pa <= pc) {
    return left;
  }

  return pb <= pc ? up : upLeft;
}

function samplePixels(png, viewportWidth, viewportHeight) {
  const xStep = Math.max(1, Math.floor(Math.min(png.width, viewportWidth) / 18));
  const yStep = Math.max(1, Math.floor(Math.min(png.height, viewportHeight) / 18));
  let count = 0;
  let luminanceTotal = 0;
  let varianceTotal = 0;
  let alphaHits = 0;

  for (let y = yStep; y < Math.min(png.height, viewportHeight); y += yStep) {
    for (let x = xStep; x < Math.min(png.width, viewportWidth); x += xStep) {
      const index = (y * png.width + x) * png.channels;
      const red = png.pixels[index];
      const green = png.pixels[index + 1];
      const blue = png.pixels[index + 2];
      const alpha = png.channels === 4 ? png.pixels[index + 3] : 255;
      const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
      const mean = (red + green + blue) / 3;

      count += 1;
      luminanceTotal += luminance;
      varianceTotal += (Math.abs(red - mean) + Math.abs(green - mean) + Math.abs(blue - mean)) / 3;

      if (alpha > 240) {
        alphaHits += 1;
      }
    }
  }

  return {
    averageLuminance: luminanceTotal / count,
    colorVariance: varianceTotal / count,
    alphaCoverage: alphaHits / count,
  };
}
