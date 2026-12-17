[CmdletBinding()]
param([switch]$Disable)

$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot 'DoAnTotNghiep\DoAnTotNghiep\DoAnTotNghiep.csproj'
if ($Disable) {
    dotnet user-secrets set 'SePay:Enabled' 'false' --project $project
    if ($LASTEXITCODE -ne 0) { throw 'Khong the tat SePay.' }
    Write-Host 'Da tat SePay. Khoi dong lai backend de ap dung.'
    return
}

$number = (Read-Host 'So tai khoan VietinBank goc da lien ket SePay').Trim()
if ($number -notmatch '^[0-9]+$') { throw 'So tai khoan chi gom cac chu so.' }
$secret = Read-Host 'API Token SePay Production (nhap an, khong them Bearer)' -AsSecureString
try {
    $token = [System.Net.NetworkCredential]::new('', $secret).Password.Trim()
    if (!$token -or $token -match '\s') { throw 'API Token khong hop le.' }
    # Send through stdin so the token stays out of the command line and shell history.
    @{
        'SePay:AccountNumber' = $number
        'SePay:ApiToken' = $token
        'SePay:Enabled' = 'true'
    } | ConvertTo-Json -Compress | dotnet user-secrets set --project $project
    if ($LASTEXITCODE -ne 0) { throw 'Khong the luu cau hinh SePay.' }
    Write-Host 'Da luu cau hinh. Khoi dong lai backend o Development de xac minh ket noi.'
}
finally {
    $token = $null
    $secret.Dispose()
}
