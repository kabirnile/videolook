$ErrorActionPreference = 'Stop'
. "E:\VideoLook-Build\scripts\env.ps1"

Add-Type -AssemblyName System.Drawing

$brandingDir = "E:\VideoLook-Build\branding"
$msixDir = "$brandingDir\msix"
$srcPath = "$brandingDir\videolook_logo.png"

if (-not (Test-Path $srcPath)) {
  throw "Source logo not found: $srcPath"
}

$csharp = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Collections.Generic;

public static class BrandIconGen {
    public static Bitmap RemapToStudioBackdrop(Bitmap src) {
        int w = src.Width;
        int h = src.Height;
        Bitmap dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        // Remap black (0,0,0) -> #0B0B0F (11,11,15) smoothly so emblem blends seamlessly
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                Color c = src.GetPixel(x, y);
                int r = 11 + (int)Math.Round(c.R * (244.0 / 255.0));
                int g = 11 + (int)Math.Round(c.G * (244.0 / 255.0));
                int b = 15 + (int)Math.Round(c.B * (240.0 / 255.0));
                dst.SetPixel(x, y, Color.FromArgb(c.A, r, g, b));
            }
        }
        return dst;
    }

    private static GraphicsPath CreateRoundedRect(RectangleF rect, float radius) {
        GraphicsPath path = new GraphicsPath();
        float d = radius * 2f;
        if (d <= 0.5f) {
            path.AddRectangle(rect);
            return path;
        }
        path.AddArc(rect.X, rect.Y, d, d, 180, 90);
        path.AddArc(rect.Right - d, rect.Y, d, d, 270, 90);
        path.AddArc(rect.Right - d, rect.Bottom - d, d, d, 0, 90);
        path.AddArc(rect.X, rect.Bottom - d, d, d, 90, 90);
        path.CloseFigure();
        return path;
    }

    public static void SaveRoundedSquarePng(Bitmap emblem, int size, string outPath, double padFraction, double radiusFraction) {
        using (Bitmap bmp = new Bitmap(size, size, PixelFormat.Format32bppArgb))
        using (Graphics g = Graphics.FromImage(bmp)) {
            g.Clear(Color.Transparent);
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.CompositingQuality = CompositingQuality.HighQuality;

            float radius = (float)(size * radiusFraction);
            using (GraphicsPath clip = CreateRoundedRect(new RectangleF(0, 0, size, size), radius)) {
                g.SetClip(clip);
                using (Brush bg = new SolidBrush(Color.FromArgb(255, 11, 11, 15))) {
                    g.FillRectangle(bg, 0, 0, size, size);
                }
                float pad = (float)(size * padFraction);
                float drawSize = size - 2f * pad;
                g.DrawImage(emblem, new RectangleF(pad, pad, drawSize, drawSize));
            }
            bmp.Save(outPath, ImageFormat.Png);
        }
    }

    public static void SaveTilePng(Bitmap emblem, int width, int height, string outPath, double padFraction) {
        using (Bitmap bmp = new Bitmap(width, height, PixelFormat.Format32bppArgb))
        using (Graphics g = Graphics.FromImage(bmp)) {
            g.Clear(Color.FromArgb(255, 11, 11, 15));
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.CompositingQuality = CompositingQuality.HighQuality;

            float minDim = Math.Min(width, height);
            float pad = (float)(minDim * padFraction);
            float drawSide = minDim - 2f * pad;
            float x = (width - drawSide) / 2f;
            float y = (height - drawSide) / 2f;
            g.DrawImage(emblem, new RectangleF(x, y, drawSide, drawSide));
            bmp.Save(outPath, ImageFormat.Png);
        }
    }

    public static void WriteIcoFromPngs(string[] pngPaths, int[] sizes, string outIcoPath) {
        int count = pngPaths.Length;
        byte[][] blobs = new byte[count][];
        for (int i = 0; i < count; i++) {
            blobs[i] = File.ReadAllBytes(pngPaths[i]);
        }

        using (FileStream fs = new FileStream(outIcoPath, FileMode.Create, FileAccess.Write))
        using (BinaryWriter bw = new BinaryWriter(fs)) {
            // ICONDIR
            bw.Write((ushort)0); // reserved
            bw.Write((ushort)1); // type = 1 (ICO)
            bw.Write((ushort)count);

            int offset = 6 + (16 * count);
            for (int i = 0; i < count; i++) {
                int s = sizes[i];
                byte dim = (s >= 256) ? (byte)0 : (byte)s;
                bw.Write(dim); // bWidth
                bw.Write(dim); // bHeight
                bw.Write((byte)0); // bColorCount
                bw.Write((byte)0); // bReserved
                bw.Write((ushort)1); // wPlanes
                bw.Write((ushort)32); // wBitCount
                bw.Write((uint)blobs[i].Length); // dwBytesInRes
                bw.Write((uint)offset); // dwImageOffset
                offset += blobs[i].Length;
            }
            for (int i = 0; i < count; i++) {
                bw.Write(blobs[i]);
            }
        }
    }
}
'@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$orig = [System.Drawing.Bitmap]::new($srcPath)
$emblem = [BrandIconGen]::RemapToStudioBackdrop($orig)
$orig.Dispose()

try {
  $squareSizes = @(16, 24, 32, 48, 64, 128, 256, 512, 1024)
  foreach ($s in $squareSizes) {
    [BrandIconGen]::SaveRoundedSquarePng($emblem, $s, "$brandingDir\icon-$s.png", 0.06, 0.18)
  }
  Copy-Item "$brandingDir\icon-512.png" "$brandingDir\icon.png" -Force
  Copy-Item "$brandingDir\icon-32.png" "$brandingDir\favicon.png" -Force

  $icoSizes = @(16, 24, 32, 48, 64, 128, 256)
  $icoPngs = $icoSizes | ForEach-Object { "$brandingDir\icon-$_.png" }
  [BrandIconGen]::WriteIcoFromPngs($icoPngs, $icoSizes, "$brandingDir\icon.ico")
  Copy-Item "$brandingDir\icon.ico" "$brandingDir\favicon.ico" -Force

  # Generate videolook-logo.svg wrapping base64 256x256 PNG inside a crisp rounded container
  $b64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes("$brandingDir\icon-256.png"))
  $svg = @"
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" role="img" aria-label="VideoLook Logo">
  <defs>
    <clipPath id="vl-round">
      <rect x="0" y="0" width="256" height="256" rx="46" ry="46"/>
    </clipPath>
  </defs>
  <rect x="0" y="0" width="256" height="256" rx="46" ry="46" fill="#0B0B0F"/>
  <image href="data:image/png;base64,$b64" x="0" y="0" width="256" height="256" clip-path="url(#vl-round)" preserveAspectRatio="xMidYMid slice"/>
</svg>
"@
  Set-Content -Path "$brandingDir\videolook-logo.svg" -Value $svg -Encoding UTF8

  # MSIX visual tile set (10% safe padding on square tiles, #0B0B0F backdrop on wide/splash)
  $msixSquareSpecs = @(
    @{ Name = "StoreLogo.png"; Size = 50 },
    @{ Name = "StoreLogo.scale-100.png"; Size = 50 },
    @{ Name = "StoreLogo.scale-200.png"; Size = 100 },
    @{ Name = "Square44x44Logo.png"; Size = 44 },
    @{ Name = "Square44x44Logo.scale-100.png"; Size = 44 },
    @{ Name = "Square44x44Logo.scale-200.png"; Size = 88 },
    @{ Name = "Square44x44Logo.targetsize-16.png"; Size = 16 },
    @{ Name = "Square44x44Logo.targetsize-24.png"; Size = 24 },
    @{ Name = "Square44x44Logo.targetsize-32.png"; Size = 32 },
    @{ Name = "Square44x44Logo.targetsize-48.png"; Size = 48 },
    @{ Name = "Square44x44Logo.targetsize-256.png"; Size = 256 },
    @{ Name = "Square71x71Logo.png"; Size = 71 },
    @{ Name = "Square71x71Logo.scale-100.png"; Size = 71 },
    @{ Name = "Square71x71Logo.scale-200.png"; Size = 142 },
    @{ Name = "Square150x150Logo.png"; Size = 150 },
    @{ Name = "Square150x150Logo.scale-100.png"; Size = 150 },
    @{ Name = "Square150x150Logo.scale-200.png"; Size = 300 },
    @{ Name = "Square310x310Logo.png"; Size = 310 },
    @{ Name = "Square310x310Logo.scale-100.png"; Size = 310 },
    @{ Name = "Square310x310Logo.scale-200.png"; Size = 620 }
  )
  foreach ($spec in $msixSquareSpecs) {
    [BrandIconGen]::SaveTilePng($emblem, $spec.Size, $spec.Size, "$msixDir\$($spec.Name)", 0.10)
  }

  $msixWideSpecs = @(
    @{ Name = "Wide310x150Logo.png"; W = 310; H = 150 },
    @{ Name = "Wide310x150Logo.scale-100.png"; W = 310; H = 150 },
    @{ Name = "Wide310x150Logo.scale-200.png"; W = 620; H = 300 },
    @{ Name = "SplashScreen.png"; W = 620; H = 300 },
    @{ Name = "SplashScreen.scale-100.png"; W = 620; H = 300 },
    @{ Name = "SplashScreen.scale-200.png"; W = 1240; H = 600 }
  )
  foreach ($spec in $msixWideSpecs) {
    [BrandIconGen]::SaveTilePng($emblem, $spec.W, $spec.H, "$msixDir\$($spec.Name)", 0.14)
  }
} finally {
  $emblem.Dispose()
}

Write-Output "BRANDING_ASSETS_GENERATED:"
Get-ChildItem $brandingDir -File | ForEach-Object { Write-Output "  $($_.Name) ($($_.Length) bytes)" }
Write-Output "MSIX_ASSETS_COUNT=$((Get-ChildItem $msixDir -File).Count)"
