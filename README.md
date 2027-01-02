# VisualPinballJS

A pinball machine in one web page. Open `VisualPinballJS.html` in a browser and play. There is nothing to install.

**Play it now:** https://gigajunky.github.io/ai/VisualPinballJS.html

- Has its own tables: JS Comet, JS Storm Lab and endless random ones.
- Opens your own Visual Pinball tables (`.vpx`, `.vpt`, or the zip you downloaded) and runs their scripts.
- Runs real machines' ROMs if you have the files: Williams/Bally from 1986 to 1998, older Williams from 1977 to 1984, Data East from 1989 to 1994, Sega and Stern from 1995 to 2014.
- Has a table editor, `VisualPinballJS-Editor.html`: make your own table, or open one you have and change it. A mod is saved as a small file with only your changes, not the author's table. Tables can also be saved as real `.vpx` files for Visual Pinball X. **New to it?** [Make your first table](https://gigajunky.github.io/ai/VisualPinballJS-Guide.html) shows how, with pictures.
- Works on computers, phones, tablets, the Steam Deck, and in VR and AR on a Meta Quest.

Some tables still look or play differently than in Visual Pinball, and a ball can get stuck.

## Your tables and ROMs

No Visual Pinball tables or ROMs are included. Tables are their authors' work and ROMs are copyrighted, so use your own files. The game reads them in your browser and never uploads them. Please don't add tables, ROMs, music or color files to this project, and don't attach them to reports.

## Play on all your devices at home

The small server lets your phone, headset and other computers use one Tables folder, and keeps your scores together. It needs only [Node.js](https://nodejs.org).

1. Put `VisualPinballJS.html`, `VisualPinballJS-Editor.html`, `VisualPinballJS-Guide.html`, `pinball-server.js` and `start-server.bat` in one folder.
2. Make a `Tables` folder there and put your tables in it. ROM zips go in `Tables/roms`. If your tables are somewhere else, start the server once and put their path in the `folders.txt` it makes (for example `Tables = D:\Pinball\Tables`), then start it again.
3. On Windows, double-click `start-server.bat`. On Linux or a Mac, run `node pinball-server.js`.
4. Open the address it shows on each device. For AR and VR, a headset's browser needs a secure page: use the web address above, or turn on "insecure origins treated as secure" for your server's address in the browser's flags.

The server is for your home network. It turns away visitors from outside, but it hands out everything in its folder, and in the folders named in `folders.txt`, to the devices at home, so keep only pinball files there and don't open its port on your router. If you reach it by a name of your own, start it with `PINBALL_HOST=that.name`.

## Report a problem

In the game: Options → **Report a problem**. Say what went wrong, look over the report, and press **Post on GitHub** (needs a free account). Without an account, press Copy and paste the report into your message. The report holds the game's version, your browser and graphics chip, the table's name and the last log lines.

## Change the game

The code is in `src/`. Don't edit the built page itself.

- `src/src/` holds the code files, with `src/template.html` and `src/style.css`. `src/build.json` lists them in order.
- `node src/build.js` checks the code and writes `VisualPinballJS.html`.
- The table editor is in `src/editor/`. `node src/build-editor.js` writes `VisualPinballJS-Editor.html`, and the guide from `src/guide/`.

Pull requests are welcome. Say which table or device you tried it on.

## License and thanks

Made by GigaJunky and Claude (Anthropic). Free software under the [GNU AGPL, version 3 or later](LICENSE): use it, change it and share it. If you share or host a changed version, share its code too.

This is a separate project, not made by the Visual Pinball team. How a `.vpx` file is laid out was learned from Visual Pinball's own source; the code here is our own. How real machines' boards work was learned from PinMAME (BSD-3-Clause), WPC-Emu (Apache-2.0) and FreeWPC. Their notices are at the end of `src/src/romemu.js`.
