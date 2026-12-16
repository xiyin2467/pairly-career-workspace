param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
function Test-PairlyService {
    try {
        $request = [System.Net.WebRequest]::Create('http://127.0.0.1:3786/')
        $request.Timeout = 1500
        $response = $request.GetResponse()
        $ready = [int]$response.StatusCode -eq 200
        $response.Close()
        return $ready
    } catch { return $false }
}
$ready = Test-PairlyService
if (!$ready) {
    $nodePath = (Get-Command node.exe -ErrorAction Stop).Source
    Start-Process -FilePath $nodePath -ArgumentList 'server.mjs' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden
    for ($attempt = 0; $attempt -lt 24; $attempt++) {
        Start-Sleep -Milliseconds 400
        if (Test-PairlyService) { $ready = $true; break }
    }
}
if (!$ready) {
    throw 'Could not start Pairly. Double click index.html to use local features.'
}
if (!$NoBrowser) { Start-Process -FilePath (Join-Path $PSScriptRoot 'index.html') }

