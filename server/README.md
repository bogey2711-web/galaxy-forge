# Galaxy server (one-time setup, free)

Shared galaxies live on a small Cloudflare Worker you own. Keys contain only the galaxy's address and a personal secret.
The server checks every key and refuses anything it isn't allowed to change, and no storage password is ever handed out.

1. Make a free account at cloudflare.com.
2. **Storage & databases → KV → Create a namespace** (call it `galaxy-forge`).
3. **Workers & Pages → Create → Start with Hello World → Deploy**, then **Edit code**, replace everything with the contents of `worker.js` and **Deploy**.
4. In the Worker's **Settings → Bindings → Add → KV namespace**: variable name `GALAXY`, pick the namespace from step 2.
5. In **Settings → Variables and secrets → Add**: a **Secret** named `CREATE_PASSWORD` with a password only you know.
6. In Galaxy Forge open **🔑 Keys → Host this galaxy on your server**, enter the Worker's address (`https://….workers.dev`) and the password, and press **Store galaxy**.
7. Create celestial or faction keys and send them to people.

Free-plan note: Cloudflare KV allows about 1,000 writes a day; each faction save and each publish is one write.
