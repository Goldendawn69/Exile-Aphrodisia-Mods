@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "GAME=G:\SteamLibrary\steamapps\common\The Exile of Aphrodisia 2023"
if not "%~1"=="" set "GAME=%~1"
set "EXE=%GAME%\The Exile of Aphrodisia (2023).exe"
set "M=%GAME%\The Exile of Aphrodisia (2023)_Data\Managed"
set "B=%GAME%\BepInEx"
set "CSC=%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if not exist "%CSC%" set "CSC=%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
if not exist "%EXE%" goto missing
if not exist "%M%\GameAssembly.dll" goto missing
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $b=[IO.File]::ReadAllBytes($env:EXE); $p=[BitConverter]::ToInt32($b,60); if ([BitConverter]::ToUInt32($b,$p) -ne 17744) {throw 'Invalid PE header'}; $a=[BitConverter]::ToUInt16($b,$p+4); if ($a -eq 34404) {Write-Host 'Game is Windows x64. Use BepInEx 5 win_x64.'} elseif ($a -eq 332) {Write-Host 'Game is Windows x86. Use BepInEx 5 win_x86.'} else {throw 'Unknown architecture'}"
if errorlevel 1 goto failed
if not exist "%B%\core\BepInEx.dll" goto loader
if not exist "%B%\config\BepInEx.cfg" goto firstrun
if not exist "%CSC%" goto compiler
if exist "%B%\plugins\Aphrodisia.AutoDevMode.dll" goto existing
if not exist "%B%\plugins" mkdir "%B%\plugins"
set "FACADE="
if exist "%M%\netstandard.dll" set FACADE=/reference:"%M%\netstandard.dll"
"%CSC%" /nologo /noconfig /nostdlib+ /target:library /platform:anycpu /out:"%B%\plugins\Aphrodisia.AutoDevMode.dll" /reference:"%M%\mscorlib.dll" /reference:"%M%\System.dll" /reference:"%M%\System.Core.dll" /reference:"%M%\UnityEngine.dll" /reference:"%M%\UnityEngine.CoreModule.dll" /reference:"%M%\GameAssembly.dll" /reference:"%B%\core\BepInEx.dll" %FACADE% "%~dp0AutoDevMode.cs"
if errorlevel 1 goto failed
echo Plugin built. Start the game and check the developer mode tick box.
goto done
:missing
echo Cannot find the game or managed assembly in "%GAME%". Drag the game folder onto this script.
goto failed
:loader
echo Extract the matching BepInEx 5 ZIP beside the game EXE. Launch to title, quit and run this again.
goto done
:firstrun
echo BepInEx config missing. Launch to title and quit. If still missing, check the loader installation.
goto done
:existing
echo The plugin already exists. Nothing was overwritten.
goto done
:compiler
echo Windows .NET Framework C# compiler missing.
:failed
echo Check the messages above.
pause
exit /b 1
:done
pause
exit /b 0
