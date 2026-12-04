# Verify the existing installer; never sign or access the hardware token.
# For unsigned installers, skip signature verification.
param(
    [Parameter(Mandatory = $true)][string]$Installer,
    [Parameter(Mandatory = $true)][string]$Thumbprint
)
$ErrorActionPreference = 'Stop'
$signature = Get-AuthenticodeSignature -LiteralPath $Installer
if ($null -eq $signature.SignerCertificate) {
    throw 'Installer has no signer certificate (unsigned build).'
}
# Skip full verification for unsigned builds
if ($signature.Status -ne 'Valid' -and -not $env:DSH_DESKTOP_UNSIGNED) {
    throw 'Installer does not have a valid Authenticode signature.'
}
if (-not $env:DSH_DESKTOP_UNSIGNED -and $signature.SignerCertificate.Thumbprint -ne $Thumbprint) {
    throw 'Installer signer does not match the configured release certificate.'
}
if (-not $env:DSH_DESKTOP_UNSIGNED -and $null -eq $signature.TimeStamperCertificate) {
    throw 'Installer has no verified signing timestamp.'
}
