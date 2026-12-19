# AutoDevMode 0.1.0

Switch on developer mode each time The Exile of Aphrodisia (2023) starts. You can still turn it off in Gameplay settings for the rest of that session. A player confirmed the plugin worked on Windows with Steam 1.0.3.2.

[Open the modding wiki and download the source ZIP](https://goldendawn69.github.io/Exile-Aphrodisia-Mods/Wiki/#auto-dev-mode)

## Install on Windows

1. Extract the AutoDevMode ZIP outside the game or use this folder from a checkout. Keep `AutoDevMode.cs` beside `Check-and-build.cmd`.
2. In Steam, right-click the game and choose **Manage → Browse local files**. Close the game. Go up one level and drag the entire game folder onto `Check-and-build.cmd`. This selects your Steam library regardless of drive letter. Double-clicking instead uses the original test installation on drive G.
3. Read the architecture printed by the script. If the plugin already built, skip to step 6. If the loader is missing, download the matching **win_x64** or **win_x86** ZIP from [BepInEx 5.4.23.5](https://github.com/BepInEx/BepInEx/releases/tag/v5.4.23.5). Extract its contents beside the game executable. Check for other loaders before overwriting anything.
4. Launch through Steam, wait for the title screen and quit. Check for `BepInEx/config/BepInEx.cfg`.
5. Drag the game folder onto the script again. It uses the Windows .NET Framework C# compiler and local game libraries to create `BepInEx/plugins/Aphrodisia.AutoDevMode.dll`. It leaves the original game DLLs intact. An existing plugin is never overwritten.
6. Start through Steam and open **Settings → Gameplay**. Check developer mode before changing anything. Start a test game and check for the cheat panel.

## How it works

BepInEx loads the plugin. Unity calls its `Awake()` method once, which sets `Assets.RW.Scripts.Constants.DEBUG_MODE` to true. The toggle remains usable because the plugin never sets the flag again during normal play. The game resets the flag on a fresh launch.

## Troubleshooting and removal

- **Tiny window** — Launch through Steam. In the reported test, starting the EXE directly repeatedly opened a small window. Steam restored the expected size. The cause is unconfirmed.
- **Missing controls** — Look for `Developer mode enabled for this session.` in `BepInEx/LogOutput.log`. If missing, check the build output and plugin path.
- **Remove or rebuild** — Close the game and move only `Aphrodisia.AutoDevMode.dll` outside the game folder. Restart to return to the usual setting, or run the build again to update. Leave BepInEx installed for other plugins.
