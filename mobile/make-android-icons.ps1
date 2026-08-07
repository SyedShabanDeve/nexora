# Draws the Nexora mark into every Android density bucket.
#
# Same geometry as the web favicon and the desktop .ico — generated rather
# than carried as binaries we can't inspect or tweak. Edit the drawing here
# and re-run; don't hand-edit the PNGs.
#
#   powershell -ExecutionPolicy Bypass -File make-android-icons.ps1

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$res  = Join-Path $root "android\app\src\main\res"

if (-not (Test-Path $res)) {
    Write-Error "No android/ folder yet. Run: npx cap add android"
    exit 1
}

# Draws the mark on a 40x40 authoring grid, scaled to $Size.
# $Inset shrinks the mark within the canvas, which adaptive icons need: the
# launcher may crop up to a quarter of each edge into a circle or squircle.
function New-Mark {
    param(
        [int]$Size,
        [switch]$Transparent,
        [double]$Inset = 1.0
    )

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g   = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode     = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

    if (-not $Transparent) {
        $g.Clear([System.Drawing.Color]::FromArgb(255, 5, 6, 10))
    }

    $s = ($Size / 40.0) * $Inset
    $pad = ($Size - 40 * $s) / 2
    $g.TranslateTransform($pad, $pad)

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
    if ($Size -ge 48) {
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

function Save-Png {
    param([System.Drawing.Bitmap]$Bitmap, [string]$Path)
    $dir = Split-Path -Parent $Path
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    $Bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $Bitmap.Dispose()
}

# Legacy launcher icons, and the adaptive foreground. The foreground is 108dp
# where only the centre 72dp is guaranteed visible, so the mark is inset to
# roughly two thirds and drawn transparent over the background colour.
$buckets = @(
    @{ dir = "mipmap-mdpi";    icon = 48;  fg = 108 },
    @{ dir = "mipmap-hdpi";    icon = 72;  fg = 162 },
    @{ dir = "mipmap-xhdpi";   icon = 96;  fg = 216 },
    @{ dir = "mipmap-xxhdpi";  icon = 144; fg = 324 },
    @{ dir = "mipmap-xxxhdpi"; icon = 192; fg = 432 }
)

foreach ($b in $buckets) {
    $dir = Join-Path $res $b.dir
    Save-Png (New-Mark -Size $b.icon) (Join-Path $dir "ic_launcher.png")
    Save-Png (New-Mark -Size $b.icon) (Join-Path $dir "ic_launcher_round.png")
    Save-Png (New-Mark -Size $b.fg -Transparent -Inset 0.62) (Join-Path $dir "ic_launcher_foreground.png")
    Write-Output "  $($b.dir): $($b.icon)px icon, $($b.fg)px foreground"
}

# The adaptive icon's background layer is a flat colour behind the foreground.
$bgXml = @'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Nexora void. Matches the app background so the icon reads as one piece. -->
    <color name="ic_launcher_background">#05060A</color>
</resources>
'@
$bgPath = Join-Path $res "values\ic_launcher_background.xml"
[System.IO.File]::WriteAllText($bgPath, $bgXml, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "  values/ic_launcher_background.xml -> #05060A"

# Splash: the mark centred on the void, one per density bucket. Portrait and
# landscape share an image; Android scales it.
$splashes = @(
    @{ dir = "drawable";             size = 480 },
    @{ dir = "drawable-port-mdpi";   size = 320 },
    @{ dir = "drawable-port-hdpi";   size = 480 },
    @{ dir = "drawable-port-xhdpi";  size = 720 },
    @{ dir = "drawable-port-xxhdpi"; size = 960 },
    @{ dir = "drawable-port-xxxhdpi";size = 1280 },
    @{ dir = "drawable-land-mdpi";   size = 320 },
    @{ dir = "drawable-land-hdpi";   size = 480 },
    @{ dir = "drawable-land-xhdpi";  size = 720 },
    @{ dir = "drawable-land-xxhdpi"; size = 960 },
    @{ dir = "drawable-land-xxxhdpi";size = 1280 }
)

foreach ($s in $splashes) {
    # Inset hard: the splash is displayed full-bleed, so the mark should sit
    # small and centred rather than filling the screen.
    Save-Png (New-Mark -Size $s.size -Inset 0.3) (Join-Path $res "$($s.dir)\splash.png")
}
Write-Output "  splash.png written for $($splashes.Count) buckets"

Write-Output "done"
