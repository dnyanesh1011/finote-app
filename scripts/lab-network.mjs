import { networkInterfaces } from "node:os";
import { isIPv4, createServer, connect } from "node:net";

export function privateIP(value) {
  return isIPv4(value) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(value);
}

export function chooseNetwork(requested, interfaces = networkInterfaces()) {
  const options = Object.entries(interfaces).flatMap(([name, list]) =>
    list.filter(i => !i.internal && privateIP(i.address)).map(i => ({ ...i, name })));
  const wifi = options.filter(i => /wi-?fi|wireless|wlan/i.test(i.name));
  const matches = requested ? options.filter(i => i.address === requested) : wifi.length ? wifi : options;
  if (matches.length !== 1) throw new Error("Select one attached private Wi-Fi IPv4 address with FINOTE_LAN_IP. Candidates: " +
    options.map(i => i.name + " " + i.address).join(", "));
  return matches[0];
}

export function accepts(network, peer) {
  if (network.address === "127.0.0.1") return peer === network.address;
  if (!privateIP(network.address) || !privateIP(peer)) return false;
  const local = network.address.split(".");
  const remote = peer.split(".");
  return network.netmask.split(".").every((mask, i) => (local[i] & mask) === (remote[i] & mask));
}

export function relay(network, port) {
  return createServer(socket => {
    if (!accepts(network, socket.remoteAddress)) return socket.destroy();
    const upstream = connect(port, "127.0.0.1");
    const close = () => { socket.destroy(); upstream.destroy(); };
    socket.on("error", close).on("close", close);
    upstream.on("error", close).on("close", close);
    socket.pipe(upstream).pipe(socket);
  });
}
