# Hosting Islet Arcade

One Node.js process serves the games and the two-player WebSocket relay. There are no accounts, persistent volumes or separate multiplayer ports. Restarting the process clears active rooms, not device-local saves. Use one replica. Players need the same game and six-character room code, not the numeric route code used by Endless.

## Docker Compose

Unzip `IsletArcade-Server.zip` or clone the repo. From its root:

```sh
docker compose config --quiet
docker compose up -d --build
curl -f http://127.0.0.1:8080/healthz
```

The default binding is loopback. For a proxy or tunnel on a different machine, set `ARCADE_BIND` in `.env` to the server's private LAN IP and allow only the proxy through your firewall. Set `ARCADE_PORT` to change the published port. Optional `PUBLIC_ORIGIN=https://arcade.denby.dev` limits browser WebSocket origins when served behind TLS. Omit the trailing slash. Local-file game clients are also accepted.

## Linux / LXC without Docker

Use Node.js 24 and npm. Extract the server ZIP to `/opt/islet-arcade` so `server.js` is directly inside it. Run `npm ci --omit=dev` there. From a source checkout instead, run `npm ci && npm run build`. For a foreground run, use `npm start`. For a system service with Node at `/usr/bin/node`, ensure the files are readable by the service user and run as root:

```sh
install -m 0644 islet-arcade.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now islet-arcade
curl -f http://127.0.0.1:8080/healthz
```

Override `HOST`, `PORT` or `PUBLIC_ORIGIN` in `/etc/default/islet-arcade` and restart the service if needed. The default is loopback. Do not run this service and Compose on the same address and port.

## HTTPS and multiplayer

Route `arcade.denby.dev` through the existing TLS proxy or tunnel to the HTTP service. Forward the entire site including `/race` with WebSocket upgrades and an idle timeout above 60 seconds. An example for Caddy on the same machine:

```caddyfile
arcade.denby.dev {
  reverse_proxy 127.0.0.1:8080
}
```

Serve the app at the domain root, not a subpath. Keep the domain under your control: it is the default server for downloaded clients. Hosted clients use their own origin. A different HTTPS origin can be entered on downloaded clients. A static file host alone cannot relay games. Install the web app from the HTTPS site; on iPhone/iPad use Safari → Share → Add to Home Screen. After the first online load the collection can open offline; online races still require a connection.

To verify, open the same game on two devices. Create a room on one, join on the other and press Ready on both. Expect a countdown, a cyan opponent, live progress and server-timed results. Unpaired rooms expire after ten minutes and races after thirty. The server relays poses and trusts client-reported finishes; it is intended for friends, not competitive rankings. The relay caps connections and messages; configure rate limiting at your public proxy as well. No room history is stored. Normal proxy logs may include IP addresses.
