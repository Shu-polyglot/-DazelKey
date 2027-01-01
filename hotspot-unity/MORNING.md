# Morning runbook: from the downloaded Unity Hub file to the live game

One step at a time. Shu does the steps marked **Shu**; everything else runs without a click. Never type a password into a chat.

| | Who | Step | Done when |
|---|---|---|---|
| 1 | **Shu** | Mac: Finder > Downloads > double-click the file that starts with "UnityHub" and ends in ".dmg" | A window with the Unity Hub icon opens (maybe a license agreement first) |
| 2 | **Shu** | Drag Unity Hub onto Applications | Unity Hub is in Applications |
| 3 | **Shu** | Open Unity Hub and sign in with Google | The Hub's main window is there |
| 4 | **Shu** | Hub > Settings > Licenses > Add > Get a free personal license, if the conditions apply | "Personal" is in the list |
| 5 | **Shu** | Install and open the Claude desktop app with the same Claude account | The app is open |
| 6 | **Shu** | On the Mac: choose a folder for this project and allow it in the Claude app: Settings > Claude Code > Remote Control | The session sees the folder |
| 7 | **Shu** | Allow the connection when the session asks | The session runs commands on the Mac |
| 8 | Claude | Steps 1 and 2 if they are still open: `Tools/mac.sh hub` (then **Shu** does 3 and 4). Clone the branch `unity` into its own folder, `hotspot-unity/Tools/mac.sh all` | `[mac] built in … s` |
| 9 | Claude | Fix what the first build shows, `Tools/serve.py`, `node Tools/check.cjs` | Both sizes start, no errors |
| 10 | Claude | Look at the world at phone and computer size (only the world is left since 2027-01-01) | The flat map, Tokyo from its own ground, and the way back; nothing else shows |
| 11 | Claude | `Tools/release.sh`, check the preview, then one push to `main` | https://gurutto-world.vercel.app shows the Unity version |

The Hub should not install an editor by itself in step 3; if it offers one, choose "Skip". The right version comes in step 8.
The Mac has to stay on, awake and online with the Claude app open during steps 8 to 11. It needs about 25 GB of free space.
If 8 GB of memory is not enough for step 8: use GitHub's machines, see README.md. That needs three secrets, which only Shu enters.
Done on the Mac (M2, 8 GB) on 2027-01-01: steps 1 to 9 and the preview of step 11. Unity Hub 4 has no headless commands; the script uses the `unity` program inside the Hub app. Going live (the push to `main`) waits for Shu's yes.
