import fs from "fs";
import path from "path";

const TMP_DATA_DIR = "/tmp/goldmonitor-data";
const TMP_NEWS_ASSETS_DIR = "/tmp/goldmonitor-assets/news";

export function isServerlessRuntime(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.LAMBDA_TASK_ROOT
  );
}

export function getBundledDataCandidates(filename: string): string[] {
  const safeName = path.basename(filename);
  const candidates = [path.join(process.cwd(), "data", safeName)];
  if (typeof __dirname !== "undefined") {
    candidates.push(
      path.resolve(__dirname, "..", "..", "..", "..", "data", safeName),
      path.resolve(__dirname, "..", "data", safeName)
    );
  }
  return Array.from(new Set(candidates));
}

export function getDataReadCandidates(filename: string): string[] {
  const safeName = path.basename(filename);
  const bundled = getBundledDataCandidates(safeName);
  if (isServerlessRuntime()) {
    return [path.join(TMP_DATA_DIR, safeName), ...bundled];
  }
  return bundled;
}

export function getWritableDataFilePath(filename: string): string {
  const safeName = path.basename(filename);
  if (isServerlessRuntime()) {
    return path.join(TMP_DATA_DIR, safeName);
  }
  return path.join(process.cwd(), "data", safeName);
}

export function readJsonData<T>(filename: string, fallback: T): T {
  const candidates = getDataReadCandidates(filename);
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(raw);
        if (parsed !== undefined && parsed !== null) {
          return parsed as T;
        }
      }
    } catch {
      // try next candidate
    }
  }
  return fallback;
}

export function writeJsonData(filename: string, data: unknown): boolean {
  const safeName = path.basename(filename);
  const primaryPath = getWritableDataFilePath(safeName);

  const tryWrite = (targetPath: string): boolean => {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), "utf-8");
    return true;
  };

  try {
    return tryWrite(primaryPath);
  } catch (err: any) {
    if (err?.code === "EROFS" || err?.code === "EACCES" || err?.code === "EPERM") {
      try {
        return tryWrite(path.join(TMP_DATA_DIR, safeName));
      } catch {
        return false;
      }
    }
    return false;
  }
}

export function resolveNewsAssetsDir(): string {
  if (isServerlessRuntime()) {
    try {
      if (!fs.existsSync(TMP_NEWS_ASSETS_DIR)) {
        fs.mkdirSync(TMP_NEWS_ASSETS_DIR, { recursive: true });
      }
      return TMP_NEWS_ASSETS_DIR;
    } catch {
      return TMP_NEWS_ASSETS_DIR;
    }
  }
  const dir = path.join(process.cwd(), "public", "assets", "news");
  try {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return dir;
  } catch {
    try {
      if (!fs.existsSync(TMP_NEWS_ASSETS_DIR)) {
        fs.mkdirSync(TMP_NEWS_ASSETS_DIR, { recursive: true });
      }
    } catch {
      // ignore
    }
    return TMP_NEWS_ASSETS_DIR;
  }
}
