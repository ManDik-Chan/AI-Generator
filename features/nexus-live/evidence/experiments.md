# Native graphics experiments

Build Release x64 from Nexus.sln. The executable renders the JSON fixture next to it. Left-drag or use the arrow keys to orbit. Use the wheel or up/down arrows to zoom. Hold Space to pause playback, press R to reset time, and Esc to exit.

| Key | Comparison mode | Single changed variable |
| --- | --- | --- |
| F1 | no-depth | Camera pass depth testing |
| F2 | no-phong | Ambient, diffuse and specular lighting |
| F3 | no-texture | UV texture sampling |
| F4 | linear-path | Quadratic corner interpolation |
| F5 | opaque | Alpha blending of the target marker |
| F6 | no-shadows | Depth-map shadow sampling |
| F7 | shifted-light | World-space light position |
| F8 | exploded | Vertical separation of the lift and cargo in the same hierarchy |

Use 1 for the warehouse overview, 2 for the first route corner, 3 for the transparent destination enclosure, and 4 to follow the AGV. Compare 2 with F4, 3 with F5 and 4 with F8. The route view draws a narrow trail near the first corner. The target view shows two cargo boxes through the enclosure. The hierarchy view separates chassis, wheels, lift and cargo; the latter two still inherit chassis motion.

Verification uses a fixed camera, scene, time and framebuffer size. It checks the parent transform and samples the rounded path for forbidden cells before drawing. It reads back a real framebuffer per run and requires each comparison hash to differ from baseline. Example:

```powershell
& .\graphics\bin\x64\Release\Nexus.exe --verify --experiment no-depth --capture depth-off.bmp
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tools/Verify-NexusGraphics.ps1 -Png
```

Boxes, the floor plane and the cylinder wheels have explicit vertices, normals and UVs. The camera pass uses an inverse-transpose normal matrix and Phong lighting. The shadow pass renders an orthographic depth map from the light and the camera pass compares nearby depth samples. The transparent target zone is drawn after opaque geometry with depth writes disabled. The AGV has chassis and wheels under a body node and cargo under a moving lift node. The server route remains a discrete four-neighbor path. The native visual rounds each corner inside a walkable cell.


## Rebuild and verify on a second Windows machine

1. Check the SHA-256 of the Windows and source archives against the published checksums. Unpack both into separate writable directories.
2. On a Windows 11 x64 desktop with an OpenGL 3.3 Core driver, run the packaged native executable beside its fixture. Use 1–4, F1–F8, drag, zoom, Space, R and Esc.
3. Install Visual Studio 2022 with Desktop development with C++, the v143 toolset and a Windows 10 or 11 SDK. In the source directory, run `powershell -NoProfile -File tools/Initialize-NexusToolchain.ps1 -GraphicsOnly`, open `graphics/Nexus.sln` and rebuild Release x64.
4. Run `powershell -NoProfile -File tools/Measure-NexusGraphics.ps1 -Executable graphics/bin/x64/Release/Nexus.exe -CaptureDirectory captures` against the rebuilt executable. Use another new output directory for the packaged executable. Record the release commit, archive and EXE SHA-256 values, Windows version, GPU, and driver.
5. Attach the CSV, PNGs and console output, and record any visual or input discrepancy. Within each camera pair the time, fixture, framebuffer size and camera are fixed. The CSV counts any RGB difference and sums absolute differences across all three channels. GPU-specific framebuffer hashes can vary across machines.
