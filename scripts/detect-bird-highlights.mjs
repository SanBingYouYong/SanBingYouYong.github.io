import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const imageDirectory = path.join(root, 'src/assets/birds');
const outputFile = path.join(root, 'src/data/birdHighlights.json');
const manualFile = path.join(root, 'src/data/birdHighlights.manual.json');
const supportedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const analysisWidth = 800;

const saturation = (red, green, blue) => {
  const maximum = Math.max(red, green, blue);
  return maximum === 0 ? 0 : (maximum - Math.min(red, green, blue)) / maximum;
};

const quantile = (values, position) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * position)];
};

const robustNormalize = (values) => {
  const median = quantile(values, 0.5);
  const upper = quantile(values, 0.98);
  const span = Math.max(upper - median, Number.EPSILON);
  return values.map((value) => Math.max(0, (value - median) / span));
};

const strongestSegmentAverage = (values) => {
  const sorted = values.sort((a, b) => b - a);
  const count = Math.max(1, Math.floor(sorted.length * 0.35));
  let total = 0;
  for (let index = 0; index < count; index += 1) total += sorted[index];
  return total / count;
};

const chooseBoundaryPair = (scores, dimension) => {
  const padding = Math.floor(dimension * 0.02);
  const minimumSpan = Math.floor(dimension * 0.2);
  const maximumSpan = Math.ceil(dimension * 0.8);
  let best;

  for (let start = padding; start < dimension - padding; start += 1) {
    const lastEnd = Math.min(dimension - padding, start + maximumSpan);
    for (let end = start + minimumSpan; end < lastEnd; end += 1) {
      const score = scores[start - 1] + scores[end - 1];
      if (!best || score > best.score) best = { start, end, score };
    }
  }

  return best;
};

const buildEdgeProfiles = (data, { width, height, channels }) => {
  const horizontalRgb = Array.from({ length: width - 1 }, () => []);
  const horizontalSaturation = Array.from({ length: width - 1 }, () => []);
  const verticalRgb = Array.from({ length: height - 1 }, () => []);
  const verticalSaturation = Array.from({ length: height - 1 }, () => []);

  for (let y = 0; y < height; y += 1) {
    for (let x = 1; x < width; x += 1) {
      const current = (y * width + x) * channels;
      const previous = current - channels;
      const redDifference = data[current] - data[previous];
      const greenDifference = data[current + 1] - data[previous + 1];
      const blueDifference = data[current + 2] - data[previous + 2];
      horizontalRgb[x - 1].push(Math.hypot(redDifference, greenDifference, blueDifference) / 441.7);
      horizontalSaturation[x - 1].push(Math.abs(
        saturation(data[current], data[current + 1], data[current + 2])
        - saturation(data[previous], data[previous + 1], data[previous + 2]),
      ));
    }
  }

  for (let y = 1; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const current = (y * width + x) * channels;
      const previous = current - width * channels;
      const redDifference = data[current] - data[previous];
      const greenDifference = data[current + 1] - data[previous + 1];
      const blueDifference = data[current + 2] - data[previous + 2];
      verticalRgb[y - 1].push(Math.hypot(redDifference, greenDifference, blueDifference) / 441.7);
      verticalSaturation[y - 1].push(Math.abs(
        saturation(data[current], data[current + 1], data[current + 2])
        - saturation(data[previous], data[previous + 1], data[previous + 2]),
      ));
    }
  }

  const combineProfiles = (rgbProfile, saturationProfile, saturationWeight) => {
    const rgb = robustNormalize(rgbProfile.map(strongestSegmentAverage));
    const chroma = robustNormalize(saturationProfile.map(strongestSegmentAverage));
    return chroma.map((value, index) => (
      saturationWeight * value + (1 - saturationWeight) * rgb[index]
    ));
  };

  return {
    x: combineProfiles(horizontalRgb, horizontalSaturation, 0.75),
    y: combineProfiles(verticalRgb, verticalSaturation, 0.65),
  };
};

const round = (value) => Number(value.toFixed(4));

const detectHighlight = async (filename) => {
  const image = sharp(path.join(imageDirectory, filename));
  const { data, info } = await image
    .resize({ width: analysisWidth, withoutEnlargement: true })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const profiles = buildEdgeProfiles(data, info);
  const x = chooseBoundaryPair(profiles.x, info.width);
  const y = chooseBoundaryPair(profiles.y, info.height);

  if (!x || !y || Math.min(x.score, y.score) < 3) {
    throw new Error('highlight boundary confidence was too low');
  }

  return {
    x: round(x.start / info.width),
    y: round(y.start / info.height),
    width: round((x.end - x.start) / info.width),
    height: round((y.end - y.start) / info.height),
  };
};

const filenames = (await readdir(imageDirectory))
  .filter((filename) => supportedExtensions.has(path.extname(filename).toLowerCase()))
  .sort();

// Photos with a hand-picked crop have no baked-in highlight to detect.
const manualHighlights = JSON.parse(await readFile(manualFile, 'utf8'));

const highlights = {};
for (const filename of filenames) {
  if (filename in manualHighlights) {
    console.log(`Kept manual crop for ${filename}`);
    continue;
  }
  try {
    highlights[filename] = await detectHighlight(filename);
    console.log(`Detected ${filename}`, highlights[filename]);
  } catch (error) {
    console.warn(`Skipped ${filename}: ${error.message}. Add it to birdHighlights.manual.json.`);
  }
}

await writeFile(outputFile, `${JSON.stringify(highlights, null, 2)}\n`);
console.log(`Wrote ${path.relative(root, outputFile)}`);
