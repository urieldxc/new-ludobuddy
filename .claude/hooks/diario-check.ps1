# Hook Stop: si hay archivos del proyecto más nuevos que DIARIO.md, pide a Claude
# que añada una entrada al diario antes de terminar. Sin git: compara fechas de modificación.
$ErrorActionPreference = 'Stop'
try {
    $raw = [Console]::In.ReadToEnd()
    $data = if ($raw.Trim()) { $raw | ConvertFrom-Json } else { $null }

    # Evita bucles: si ya estamos continuando por un Stop hook, no volver a bloquear.
    if ($data -and $data.stop_hook_active) { exit 0 }

    $root = if ($env:CLAUDE_PROJECT_DIR) { $env:CLAUDE_PROJECT_DIR } else { (Get-Location).Path }
    $diario = Join-Path $root 'DIARIO.md'
    if (-not (Test-Path $diario)) { exit 0 }
    $diarioTime = (Get-Item $diario).LastWriteTime

    $excluir = '\\(\.claude|node_modules|\.git|dist|build|\.dart_tool)(\\|$)'
    $cambiados = Get-ChildItem -Path $root -Recurse -File -Force -ErrorAction SilentlyContinue |
        Where-Object {
            $_.FullName -notmatch $excluir -and
            $_.Name -notin @('DIARIO.md', 'CLAUDE.md') -and
            $_.LastWriteTime -gt $diarioTime
        }

    if ($cambiados) {
        $lista = ($cambiados | Select-Object -First 5 | ForEach-Object {
            $_.FullName.Substring($root.Length).TrimStart('\')
        }) -join ', '
        # Texto solo ASCII: PowerShell 5.1 lee este archivo como ANSI y estropearia los acentos.
        $reason = "Hay cambios posteriores a la ultima entrada de DIARIO.md ($lista). Antes de terminar, anade al principio de DIARIO.md una entrada de una o dos lineas con el formato 'AAAA-MM-DD - tipo - que cambio (spec/archivo)', siguiendo el estilo de las entradas existentes. Si los cambios no son relevantes, registra igualmente una linea breve."
        @{ decision = 'block'; reason = $reason } | ConvertTo-Json -Compress
    }
    exit 0
} catch {
    # Un fallo del hook nunca debe bloquear el trabajo.
    exit 0
}
