# The Odd Arcade

[Play The Odd Arcade](https://fenczikstudios.github.io/OddArcade/) by Fenczik Studios.

This repository contains the static website and two browser releases. GitHub Pages serves the root of main. Keep paths relative and case-sensitive.

* [Perennial Spirits](games/perennial-spirits/) loads individual textures over HTTP.
* [Spaceman Jim](games/spaceman-jim/) supports touch, keyboard and mouse. Tap Start or press Enter. Drag Move to run or steer and hold Fire to shoot. Press T to toggle touch controls.

For a local preview, run a static HTTP server from the parent directory and open /OddArcade/. The offline texture bundle is omitted. Browser saves and settings stay on the origin where you played. Existing local saves do not transfer to GitHub Pages. The games retain their original storage keys and controls.

## Browser performance

The cabinet loads only its own images. Down focuses the first game and Left or Right switches between games. In Perennial Spirits the title sticker returns to the arcade. Spaceman Jim loads five menu images before fetching mission art. New Run waits for any remaining images. Percentages count decoded files in each stage. Reduced motion disables loading screen animation.

The hosted copies use lossless WebP artwork. Keep the independent source projects and original PNGs outside this release. Preserve the hosted loaders, artwork paths and relative URLs when importing later game updates.
