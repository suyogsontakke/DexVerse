# Starts DEXVERSE. If the Gemini key is missing, it opens a small box to paste it.
# The key is saved only in the .env file on this computer.
param([switch]$NoBrowser)
$envFile = Join-Path $PSScriptRoot '.env'
if (-not (Test-Path $envFile)) { Copy-Item (Join-Path $PSScriptRoot '.env.example') $envFile }

function Show-KeyBox($message) {
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  $form = New-Object Windows.Forms.Form -Property @{ Text = 'DEXVERSE - Gemini key'; ClientSize = '520,170'; StartPosition = 'CenterScreen'; TopMost = $true; FormBorderStyle = 'FixedDialog'; MaximizeBox = $false; MinimizeBox = $false; Font = (New-Object Drawing.Font 'Segoe UI', 11) }
  $label = New-Object Windows.Forms.Label -Property @{ Text = $message; Location = '20,18'; Size = '480,50' }
  $box = New-Object Windows.Forms.TextBox -Property @{ Location = '20,75'; Size = '480,30'; UseSystemPasswordChar = $true }
  $ok = New-Object Windows.Forms.Button -Property @{ Text = 'OK'; Location = '390,118'; Size = '110,36'; DialogResult = 'OK' }
  $form.Controls.AddRange(@($label, $box, $ok))
  $form.AcceptButton = $ok
  $form.Add_Shown({ $form.Activate(); $box.Focus() })
  if ($form.ShowDialog() -eq 'OK') { return $box.Text.Trim() }
  return $null
}

if (-not (Select-String -Path $envFile -Pattern '^GEMINI_API_KEY=\s*\S' -Quiet)) {
  $message = 'Apni Gemini API key yahan paste karo (Ctrl + V), phir OK dabao.'
  while ($true) {
    $key = Show-KeyBox $message
    if ($null -eq $key) { 'Cancelled. No key saved.'; exit 1 }
    if ($key -match '^[\w.-]{30,}$') { break }
    $message = 'Ye key poori nahi lagi. Google AI Studio se dobara copy karke paste karo.'
  }
  (Get-Content $envFile) -replace '^GEMINI_API_KEY=.*', "GEMINI_API_KEY=$key" | Set-Content $envFile -Encoding ascii
  'Key saved.'
}

if (-not $NoBrowser) { Start-Process powershell -WindowStyle Hidden -ArgumentList '-NoProfile', '-Command', 'Start-Sleep 2; Start-Process http://localhost:3000' }
Set-Location $PSScriptRoot
node server.mjs
