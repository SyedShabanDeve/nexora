# Draws the Nexora mark and writes build/icon.ico and build/icon.png.
#
# electron-builder wants a multi-size .ico for the Windows installer, window
# and taskbar, and a 1024px .png it converts into the macOS .icns and the
# Linux icon set. Rather than carry binary assets we can't inspect or tweak,
# the mark is drawn from the same geometry as the web favicon and packed here.
#
#   powershell -ExecutionPolicy Bypass -File build/make-icon.ps1

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# Draws the mark at an arbitrary size and returns the bitmap.
function New-MarkBitmap {
    param([int]$Size)

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g   = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

    $s = $Size / 40.0   # the mark is authored on a 40x40 grid

    # --- rounded-square backdrop -------------------------------------
    $r    = 9 * $s
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc(0, 0, $r * 2, $r * 2, 180, 90)
    $path.AddArc($Size - $r * 2, 0, $r * 2, $r * 2, 270, 90)
    $path.AddArc($Size - $r * 2, $Size - $r * 2, $r * 2, $r * 2, 0, 90)
    $path.AddArc(0, $Size - $r * 2, $r * 2, $r * 2, 90, 90)
    $path.CloseFigure()
    $bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 5, 6, 10))
    $g.FillPath($bg, $path)

    # --- containment shell (hexagon) ---------------------------------
    $hex = @(
        (New-Object System.Drawing.PointF((20 * $s), (4.6 * $s))),
        (New-Object System.Drawing.PointF((33.9 * $s), (12.6 * $s))),
        (New-Object System.Drawing.PointF((33.9 * $s), (28.4 * $s))),
        (New-Object System.Drawing.PointF((20 * $s), (36.4 * $s))),
        (New-Object System.Drawing.PointF((6.1 * $s), (28.4 * $s))),
        (New-Object System.Drawing.PointF((6.1 * $s), (12.6 * $s)))
    )
    $shell = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        (New-Object System.Drawing.PointF(0, (4 * $s))),
        (New-Object System.Drawing.PointF(0, (36 * $s))),
        [System.Drawing.Color]::FromArgb(255, 179, 242, 255),
        [System.Drawing.Color]::FromArgb(255, 124, 102, 245))
    $pen = New-Object System.Drawing.Pen($shell, [Math]::Max(1.2, 2.0 * $s))
    $pen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $g.DrawPolygon($pen, $hex)

    # --- orbital pass -------------------------------------------------
    # Skipped on tiny icons, where it collapses into a smudge.
    if ($Size -ge 32) {
        $state = $g.Save()
        $g.TranslateTransform((20 * $s), (20 * $s))
        $g.RotateTransform(-28)
        $orbit = New-Object System.Drawing.Pen(
            [System.Drawing.Color]::FromArgb(150, 156, 141, 255), [Math]::Max(1.0, 1.3 * $s))
        $g.DrawEllipse($orbit, (-13.5 * $s), (-5.2 * $s), (27 * $s), (10.4 * $s))
        $orbit.Dispose()
        $g.Restore($state)
    }

    # --- core ---------------------------------------------------------
    $glow = New-Object System.Drawing.Drawing2D.GraphicsPath
    $glow.AddEllipse((13.5 * $s), (13.5 * $s), (13 * $s), (13 * $s))
    $halo = New-Object System.Drawing.Drawing2D.PathGradientBrush($glow)
    $halo.CenterColor    = [System.Drawing.Color]::FromArgb(255, 255, 255, 255)
    $halo.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 22, 191, 228))
    $g.FillPath($halo, $glow)

    $core = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 234, 252, 255))
    $g.FillEllipse($core, (17.6 * $s), (17.6 * $s), (4.8 * $s), (4.8 * $s))

    $g.Dispose()
    return $bmp
}

# --- icon.ico ---------------------------------------------------------
$sizes = @(256, 128, 64, 48, 32, 16)
$pngs  = @()

foreach ($size in $sizes) {
    $bmp    = New-MarkBitmap -Size $size
    $stream = New-Object System.IO.MemoryStream
    $bmp.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
    $pngs += , $stream.ToArray()
    $stream.Dispose()
    $bmp.Dispose()
}

# Vista and later accept PNG-compressed icon entries, which keeps the file
# small and avoids hand-rolling BMP masks.
$out    = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter($out)

$writer.Write([UInt16]0)              # reserved
$writer.Write([UInt16]1)              # type: icon
$writer.Write([UInt16]$sizes.Count)

$offset = 6 + (16 * $sizes.Count)
for ($i = 0; $i -lt $sizes.Count; $i++) {
    $dim = $sizes[$i]
    # 256 is encoded as 0 — the field is a single byte.
    $dimByte = 0
    if ($dim -lt 256) { $dimByte = $dim }
    $writer.Write([Byte]$dimByte)     # width
    $writer.Write([Byte]$dimByte)     # height
    $writer.Write([Byte]0)            # palette count
    $writer.Write([Byte]0)            # reserved
    $writer.Write([UInt16]1)          # colour planes
    $writer.Write([UInt16]32)         # bits per pixel
    $writer.Write([UInt32]$pngs[$i].Length)
    $writer.Write([UInt32]$offset)
    $offset += $pngs[$i].Length
}
foreach ($png in $pngs) { $writer.Write($png) }

$writer.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $root "icon.ico"), $out.ToArray())
$writer.Dispose()
$out.Dispose()

Write-Output "wrote build/icon.ico ($($sizes -join ', ') px)"

# --- icon.png ---------------------------------------------------------
# electron-builder derives the macOS .icns and every Linux size from this
# one file, so it has to be at least 512px. 1024 keeps Retina crisp.
$big = New-MarkBitmap -Size 1024
$big.Save((Join-Path $root "icon.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$big.Dispose()

Write-Output "wrote build/icon.png (1024 px)"
