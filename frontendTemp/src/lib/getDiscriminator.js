import { sha256 } from "js-sha256";

export default function getDiscriminator(name) {
  return Buffer.from(
    sha256.digest(`global:${name}`)
  ).slice(0, 8);
}