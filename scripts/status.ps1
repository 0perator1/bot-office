# Send a status update to the Bot Office (Windows).
# Example:
#   .\status.ps1 -Agent Zora -State working -Text "Plant Aufgabe"
#   .\status.ps1 -Agent Nova -State working -Text "Plant Aufgabe"    # alias
param(
  [Parameter(Mandatory = $true)][string]$Agent,
  [Parameter(Mandatory = $true)][ValidateSet("working","waiting","error","done","idle","pause")][string]$State,
  [string]$Text = "",
  [string]$TokenFile = (Join-Path $PSScriptRoot "..\.status-token"),
  [string]$UrlFile = (Join-Path $PSScriptRoot "..\.office-url")
)

$token = if ($env:STATUS_TOKEN) { $env:STATUS_TOKEN } elseif (Test-Path $TokenFile) { (Get-Content -Raw $TokenFile).Trim() } else { throw "STATUS_TOKEN missing (set the env var or create .status-token)" }
$base = if ($env:BOT_OFFICE_URL) { $env:BOT_OFFICE_URL } elseif (Test-Path $UrlFile) { (Get-Content -Raw $UrlFile).Trim() } else { "http://127.0.0.1:8787" }
$base = $base.TrimEnd("/")
$body = @{ agent = $Agent; state = $State; text = $Text } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "$base/api/status" -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body $body
