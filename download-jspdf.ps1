# PowerShell script to download jsPDF library locally

Write-Host "Downloading jsPDF library..." -ForegroundColor Cyan

$jspdfUrl = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
$outputPath = "jspdf.umd.min.js"

try {
    # Download the file
    Invoke-WebRequest -Uri $jspdfUrl -OutFile $outputPath -UseBasicParsing
    
    Write-Host "✓ Successfully downloaded jsPDF to: $outputPath" -ForegroundColor Green
    Write-Host ""  
    Write-Host "Next steps:" -ForegroundColor Yellow
    Write-Host "1. The file is now in your extension folder"
    Write-Host "2. Reload your extension in Chrome (chrome://extensions/)"
    Write-Host "3. The PDF export should now work!"
    
} catch {
    Write-Host "✗ Error downloading jsPDF: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Alternative: Download manually" -ForegroundColor Yellow
    Write-Host "1. Visit: $jspdfUrl"
    Write-Host "2. Save as: jspdf.umd.min.js"
    Write-Host "3. Place in the extension folder"
}
