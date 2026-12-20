const CJK = "\\u3000-\\u303f\\u3100-\\u312f\\u3400-\\u4dbf\\u4e00-\\u9fff\\uff00-\\uffef";
const cjkGap = new RegExp(`(?<=[${CJK}])[ \\t]+(?=[${CJK}])`, "g");

function cleanOcrLine(s: string): string {
  return s
    .replace(/ㄨ/g, "x") // 要乘號的話改成 '×'
    .replace(/^[lI](?=\s*x\b)/i, "1")
    .replace(cjkGap, "") // 移除中文與中文之間的空格
    .replace(/\s\(\s/, "（")
    .replace(/\s\)\s?/, "）")
    .trim();
}

export function compareOcrLines(
  lines: OcrRecognizedLine[],
  region: OcrRegion,
  scaleFactor: number,
  overlayOrigin: { x: number; y: number },
): OcrResult[] {
  return lines
    .filter((line) => line.text.trim().length > 0)
    .map((line) => ({
      name: cleanOcrLine(line.text),
      price: null,
      x: region.x + region.width - overlayOrigin.x + 12,
      y: region.y + line.centerY / scaleFactor - overlayOrigin.y,
    }));
}
