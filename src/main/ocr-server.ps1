[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType=WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType=WindowsRuntime]

$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($op, $type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait(-1) | Out-Null
  $task.Result
}

$language = if ($env:OCR_LANGUAGE) { $env:OCR_LANGUAGE } elseif ($args[0]) { $args[0] } else { 'en-US' }
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new($language))
$languageSupported = $null -ne $engine
if (-not $engine) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }

[Console]::Out.WriteLine((@{ ready = $true; languageSupported = $languageSupported } | ConvertTo-Json -Compress))
[Console]::Out.Flush()

while ($null -ne ($line = [Console]::In.ReadLine())) {
  if ([string]::IsNullOrWhiteSpace($line)) { continue }
  $id = $null
  $stream = $null
  $randomAccessStream = $null
  $bitmap = $null
  try {
    if (-not $engine) { throw "No supported Windows OCR language is installed." }
    $request = $line | ConvertFrom-Json
    $id = $request.id
    $bytes = [Convert]::FromBase64String($request.png)
    $stream = New-Object System.IO.MemoryStream(,$bytes)
    $randomAccessStream = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($stream)

    $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($randomAccessStream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    $lines = @($result.Lines | ForEach-Object {
      $ocrLine = $_
      $words = @($ocrLine.Words)
      if ($words.Count -eq 0) {
        @{ text = $ocrLine.Text; centerY = 0 }
      } else {
        $top = ($words | ForEach-Object { $_.BoundingRect.Y } | Measure-Object -Minimum).Minimum
        $bottom = ($words | ForEach-Object { $_.BoundingRect.Y + $_.BoundingRect.Height } | Measure-Object -Maximum).Maximum
        @{ text = $ocrLine.Text; centerY = ($top + $bottom) / 2 }
      }
    })
    $output = @{ id = $id; ok = $true; lines = $lines } | ConvertTo-Json -Compress -Depth 4
  } catch {
    $output = @{ id = $id; ok = $false; error = $_.Exception.Message } | ConvertTo-Json -Compress
  } finally {
    if ($bitmap) { $bitmap.Dispose() }
    if ($stream) { $stream.Dispose() }
  }
  [Console]::Out.WriteLine($output)
  [Console]::Out.Flush()
}
