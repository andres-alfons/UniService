# pruebas.ps1 — funciones de apoyo para las pruebas manuales de la API de UniService.
# Cargar en cada consola nueva (desde la carpeta pruebas):   . .\pruebas.ps1
# Lee los correos, claves y servicios del archivo .env (no hay que escribirlos aquí).

$ENVV = @{}
Get-Content (Join-Path $PSScriptRoot ".env") | Where-Object { $_ -match '^\s*[A-Z_]+=' } | ForEach-Object {
  $k, $v = $_ -split '=', 2; $ENVV[$k.Trim()] = $v.Trim()
}
$API = if ($ENVV.API_URL) { $ENVV.API_URL.TrimEnd('/') } else { "https://uniservice-bepk.onrender.com" }

function Api($metodo, $ruta, $token = $null, $body = $null, $extra = @{}) {
  $h = @{} + $extra
  if ($token) { $h["Authorization"] = "Bearer $token" }
  $p = @{ Method = $metodo; Uri = "$API$ruta"; Headers = $h; UseBasicParsing = $true }
  if ($null -ne $body) {
    $p.ContentType = "application/json; charset=utf-8"
    $p.Body = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6))
  }
  try { $r = Invoke-WebRequest @p; "$($r.StatusCode) $($r.Content)" }
  catch { "$([int]$_.Exception.Response.StatusCode) $($_.ErrorDetails.Message)" }
}

function Login($correo, $clave) {
  $r = Api POST /api/auth/login $null @{ correo = $correo; password = $clave }
  if ($r -notmatch '^200 ') { Write-Warning "No se pudo iniciar sesión con $correo -> $r"; return $null }
  ($r -replace '^\d+ ', '' | ConvertFrom-Json).token
}

Write-Host "Iniciando sesión con los usuarios A y B (si Render está dormido puede tardar ~1 minuto)..."
$TA = Login $ENVV.CORREO_A $ENVV.PASS_A   # usuario A = prestador
$TB = Login $ENVV.CORREO_B $ENVV.PASS_B   # usuario B = cliente

# Servicio base válido (CE-01). Svc @{campo=valor} cambia solo ese campo.
$SERV = @{ titulo = "Tutoría de Cálculo I"; descripcion = "Tutorías personalizadas de cálculo diferencial";
  id_categoria = 1; precio = 30000; unidad_precio = "hora"; modalidad = "virtual";
  disponibilidad = "siempre"; contacto = "3001234567" }
function Svc($c = @{}) { $b = $SERV.Clone(); foreach ($k in $c.Keys) { $b[$k] = $c[$k] }; $b }

# Solicitud base válida (CE-01 del módulo 2) al servicio de Tutorías del .env.
$SOL = @{ id_servicio = [int]($(if ($ENVV.SERVICIO_TUTORIA) { $ENVV.SERVICIO_TUTORIA } else { 80 }));
  descripcion = "Necesito ayuda con derivadas parciales"; presupuesto = 50000;
  fecha_deseada = (Get-Date).AddDays(7).ToString("yyyy-MM-dd"); hora_deseada = "15:00" }
function Sol($c = @{}) { $b = $SOL.Clone(); foreach ($k in $c.Keys) { $b[$k] = $c[$k] }; $b }

if ($TA -and $TB) { Write-Host "Listo: `$TA (prestador) y `$TB (cliente) tienen sesión. API: $API" -ForegroundColor Green }
