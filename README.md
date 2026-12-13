# CRACK GitHub Pages build

Upload the **contents** of this folder (including the hidden `.nojekyll` file) to the root of a new GitHub repository using GitHub Desktop. Push the commit, then choose the publishing branch and `/ (root)` under Settings → Pages → Deploy from a branch. Publish only if you have the rights to distribute the included game files.

Keep the folder structure unchanged. Files larger than 25 MB are stored in parts of up to 20 MB. The game reads them automatically on HTTPS or localhost; do not double-click index.html. Chrome desktop with WebGPU is recommended. The first load transfers hundreds of megabytes. Browser saves are separate from localhost saves.

For private multiplayer, enter `wss://crack-room-qa-20261213.tinkles.workers.dev` on both clients. The game is still hosted separately from this relay. Enable voice and hold V to talk.

Preview from this folder with `python3 -m http.server 8911 --bind 127.0.0.1`, then open http://127.0.0.1:8911/.
