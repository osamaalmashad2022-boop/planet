$WshShell = New-Object -comObject WScript.Shell
$DesktopPath = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = "$DesktopPath\Solar System.lnk"
$TargetFile = "$PSScriptRoot\run_project.bat"
$IconLocation = "shell32.dll,13"

$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $TargetFile
$Shortcut.WorkingDirectory = $PSScriptRoot
$Shortcut.IconLocation = $IconLocation
$Shortcut.Save()

Write-Host "Shortcut created at $ShortcutPath"
