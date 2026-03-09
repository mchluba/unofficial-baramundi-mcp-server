Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# Simple one-command usage: .\create-baramundi-client-cert.ps1
# Optional overrides via env vars (no CLI parameters needed):
# BARAMUNDI_CERT_SUBJECT, BARAMUNDI_CERT_OUTPUT_DIR, BARAMUNDI_CERT_VALIDITY_DAYS, OPENSSL_PATH
$SubjectName = if ($env:BARAMUNDI_CERT_SUBJECT) { $env:BARAMUNDI_CERT_SUBJECT } else { "bConnect-internet-client" }
$OutputDir = if ($env:BARAMUNDI_CERT_OUTPUT_DIR) { $env:BARAMUNDI_CERT_OUTPUT_DIR } else { ".\\certs" }
$ValidityDays = if ($env:BARAMUNDI_CERT_VALIDITY_DAYS) { [int]$env:BARAMUNDI_CERT_VALIDITY_DAYS } else { 825 }
$OpenSslPath = if ($env:OPENSSL_PATH) { $env:OPENSSL_PATH } else { "C:\\Program Files\\OpenSSL-Win64\\bin\\openssl.exe" }

if (-not (Test-Path -Path $OutputDir)) {
    New-Item -Path $OutputDir -ItemType Directory | Out-Null
}

if ($ValidityDays -le 0) {
    throw "ValidityDays must be a positive integer."
}

$resolvedOpenSsl = $null
if (Test-Path -Path $OpenSslPath) {
    $resolvedOpenSsl = (Resolve-Path -Path $OpenSslPath).Path
} else {
    $opensslFromPath = Get-Command openssl -ErrorAction SilentlyContinue
    if ($null -ne $opensslFromPath) {
        $resolvedOpenSsl = $opensslFromPath.Source
    }
}

if ($null -ne $resolvedOpenSsl) {
    Write-Host ""
    Write-Host "OpenSSL detected at: $resolvedOpenSsl"
    Write-Host "Generating key + cert (no PFX)..."

    $keyPath = Join-Path $OutputDir "$SubjectName.key"
    $crtPath = Join-Path $OutputDir "$SubjectName.crt"
    $cerPath = Join-Path $OutputDir "$SubjectName.cer"
    $cfgPath = Join-Path $OutputDir "$SubjectName.openssl.cnf"

    # OpenSSL config ensures EKU=clientAuth and KeyUsage=digitalSignature.
    $opensslConfig = @"
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
x509_extensions = v3_req

[dn]
CN = $SubjectName

[v3_req]
keyUsage = digitalSignature
extendedKeyUsage = clientAuth
"@

    Set-Content -Path $cfgPath -Value $opensslConfig -NoNewline -Encoding Ascii

    & "$resolvedOpenSsl" req -x509 -nodes -newkey rsa:2048 -days $ValidityDays -keyout $keyPath -out $crtPath -config $cfgPath | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "OpenSSL failed while generating key/cert."
    }

    & "$resolvedOpenSsl" x509 -in $crtPath -outform der -out $cerPath | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw "OpenSSL failed while converting cert to .cer (DER)."
    }

    $keyPem = Get-Content -Raw -Path $keyPath
    $certPem = Get-Content -Raw -Path $crtPath
    $keyBase64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($keyPem))
    $certBase64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($certPem))

    Write-Host "Generated files:"
    Write-Host "- Client cert: $crtPath"
    Write-Host "- Client key: $keyPath"

    Write-Host ""
    Write-Host "ENV values (requested):"
    Write-Host "BARAMUNDI_CLIENT_CERT_BASE64=$certBase64"
    Write-Host "BARAMUNDI_CLIENT_KEY_BASE64=$keyBase64"

    # Keep only PEM artifacts as requested.
    if (Test-Path -Path $cerPath) {
        Remove-Item -Path $cerPath -Force
    }
    if (Test-Path -Path $cfgPath) {
        Remove-Item -Path $cfgPath -Force
    }
    $legacyKeyPemPath = Join-Path $OutputDir "$SubjectName.key.pem"
    $legacyCertPemPath = Join-Path $OutputDir "$SubjectName.cert.pem"
    if (Test-Path -Path $legacyKeyPemPath) {
        Remove-Item -Path $legacyKeyPemPath -Force
    }
    if (Test-Path -Path $legacyCertPemPath) {
        Remove-Item -Path $legacyCertPemPath -Force
    }
    Get-ChildItem -Path $OutputDir -Filter "*.pem" -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue

    Write-Host ""
    Write-Host "Cleanup complete: only .crt and .key files were kept in $OutputDir"
} else {
    Write-Warning "OpenSSL not found. Set -OpenSslPath explicitly or add openssl to PATH."
    throw "Cannot continue without OpenSSL because this script now generates PEM cert/key directly."
}

Write-Host ""
Write-Host "Done."
Write-Host "Keep private key material secure and never upload private keys to baramundi."
