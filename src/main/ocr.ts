import { spawn, type ChildProcessWithoutNullStreams } from "child_process";
import { readFileSync } from "fs";
import { join } from "path";
import { createInterface } from "readline";
import { app, desktopCapturer, screen } from "electron";
import { config } from "./config";
import { compareOcrLines } from "./lib/ocrCoordinates";
import { showOcrResults, win } from "./overlayWindow";

interface OcrResponse {
  id?: number;
  ready?: boolean;
  languageSupported?: boolean;
  ok?: boolean;
  lines?: OcrRecognizedLine[];
  error?: string;
}

interface PendingRequest {
  resolve: (lines: OcrRecognizedLine[]) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

class OcrServer {
  private readonly process: ChildProcessWithoutNullStreams;
  private readonly pending = new Map<number, PendingRequest>();
  private readonly ready: Promise<void>;
  private readonly startupTimer: NodeJS.Timeout;
  private nextId = 1;
  private isReady = false;
  private languageSupported = false;

  constructor() {
    const scriptPath = join(app.getAppPath(), "src", "main", "ocr-server.ps1");
    const encodedScript = readFileSync(scriptPath, "utf8");
    const encodedCommand = Buffer.from(encodedScript, "utf16le").toString("base64");
    this.process = spawn("powershell.exe", ["-NoProfile", "-NoLogo", "-NonInteractive", "-EncodedCommand", encodedCommand], {
      windowsHide: true,
      env: { ...process.env, OCR_LANGUAGE: "zh-TW" },
    });

    let resolveReady!: () => void;
    let rejectReady!: (error: Error) => void;
    this.ready = new Promise<void>((resolve, reject) => {
      resolveReady = resolve;
      rejectReady = reject;
    });
    this.startupTimer = setTimeout(() => {
      if (this.isReady) return;
      rejectReady(new Error("OCR server startup timed out"));
      this.process.kill();
    }, 15_000);
    void this.ready.catch((error: unknown) => console.error("[OCR] Initialization failed:", error));

    const reader = createInterface({ input: this.process.stdout });
    reader.on("line", (line) => {
      let response: OcrResponse;
      try {
        response = JSON.parse(line) as OcrResponse;
      } catch (error) {
        console.error("[OCR] Invalid server response:", line, error);
        return;
      }

      if (response.ready) {
        this.isReady = true;
        this.languageSupported = response.languageSupported === true;
        clearTimeout(this.startupTimer);
        resolveReady();
        return;
      }
      if (response.id === undefined) return;

      const request = this.pending.get(response.id);
      if (!request) return;
      clearTimeout(request.timer);
      this.pending.delete(response.id);
      if (response.ok && response.lines) request.resolve(response.lines);
      else request.reject(new Error(response.error || "OCR recognition failed"));
    });

    const errorReader = createInterface({ input: this.process.stderr });
    errorReader.on("line", (line) => {
      const message = line.trim();
      if (message && message !== "#< CLIXML") console.error("[OCR PowerShell]", message);
    });
    this.process.stdin.on("error", (error) => this.rejectPending(error));
    this.process.on("error", (error) => {
      clearTimeout(this.startupTimer);
      if (!this.isReady) rejectReady(error);
      this.rejectPending(error);
    });
    this.process.on("exit", (code, signal) => {
      clearTimeout(this.startupTimer);
      const error = new Error(`OCR process exited (code=${code}, signal=${signal})`);
      if (!this.isReady) rejectReady(error);
      this.rejectPending(error);
    });
  }

  async recognize(png: Buffer): Promise<OcrRecognizedLine[]> {
    await this.ready;
    const id = this.nextId++;
    return new Promise<OcrRecognizedLine[]>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("OCR recognition timed out"));
      }, 10_000);
      this.pending.set(id, { resolve, reject, timer });
      this.process.stdin.write(`${JSON.stringify({ id, png: png.toString("base64") })}\n`, (error) => {
        if (!error) return;
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error);
      });
    });
  }

  async supportsTraditionalChinese() {
    try {
      await this.ready;
      return this.languageSupported;
    } catch {
      return false;
    }
  }

  close() {
    this.process.kill();
  }

  private rejectPending(error: Error) {
    for (const [id, request] of this.pending) {
      clearTimeout(request.timer);
      request.reject(error);
      this.pending.delete(id);
    }
  }
}

let server: OcrServer | undefined;

export function setupOcr() {
  if (process.platform !== "win32") return;
  if (config.poeVersion !== "2") return;
  server = new OcrServer();
  app.once("will-quit", () => server?.close());
}

export function getTraditionalChineseOcrSupport() {
  return server?.supportsTraditionalChinese() ?? Promise.resolve(false);
}

export function installTraditionalChineseOcr() {
  if (process.platform !== "win32") return Promise.resolve(false);
  const encodedInstallScript = Buffer.from(
    "Get-WindowsCapability -Online | Where-Object { $_.Name -Like 'Language.OCR*zh-TW*' } | Add-WindowsCapability -Online",
    "utf16le",
  ).toString("base64");
  const command = `Start-Process -FilePath 'powershell.exe' -Verb RunAs -ArgumentList '-NoProfile -NoExit -EncodedCommand ${encodedInstallScript}'`;
  return new Promise<boolean>((resolve) => {
    const installer = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", command], { windowsHide: true, stdio: "ignore" });
    installer.once("error", () => resolve(false));
    installer.once("spawn", () => {
      installer.unref();
      resolve(true);
    });
  });
}

export async function runOcr(region: OcrRegion) {
  if (!server) throw new Error("Windows OCR is only available on Windows");
  if (![region.x, region.y, region.width, region.height].every(Number.isFinite) || region.width <= 0 || region.height <= 0) {
    throw new Error("The OCR region is invalid; select the region again");
  }
  const display = screen.getDisplayNearestPoint({ x: region.x, y: region.y });
  const localX = region.x - display.bounds.x;
  const localY = region.y - display.bounds.y;
  const { width, height } = display.bounds;
  if (localX < 0 || localY < 0 || localX + region.width > width || localY + region.height > height) {
    throw new Error("The OCR region is invalid; select the region again");
  }

  const scaleFactor = display.scaleFactor;
  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: {
      width: Math.round(display.size.width * scaleFactor),
      height: Math.round(display.size.height * scaleFactor),
    },
  });
  const source = sources.find((item) => item.display_id === String(display.id));
  if (!source) throw new Error("Unable to capture the selected display");

  const png = source.thumbnail
    .crop({
      x: Math.round(localX * scaleFactor),
      y: Math.round(localY * scaleFactor),
      width: Math.round(region.width * scaleFactor),
      height: Math.round(region.height * scaleFactor),
    })
    .toPNG();
  const recognizedLines = await server.recognize(png);
  if (!win || win.isDestroyed()) throw new Error("The overlay window is unavailable");
  const { x, y } = win.getBounds();
  showOcrResults(compareOcrLines(recognizedLines, region, scaleFactor, { x, y }));
}
