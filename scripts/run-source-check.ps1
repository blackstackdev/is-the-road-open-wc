$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $ProjectRoot
try {
  npm run sources:check
  if ($LASTEXITCODE -ne 0) { throw "Source checker exited with code $LASTEXITCODE" }
  npm run operations:validate
  if ($LASTEXITCODE -ne 0) { throw "Operations validation exited with code $LASTEXITCODE" }
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Production build exited with code $LASTEXITCODE" }
}
finally {
  Pop-Location
}
