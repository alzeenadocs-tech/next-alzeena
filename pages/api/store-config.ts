import type { NextApiRequest, NextApiResponse } from "next";
import { STORE_URL } from "../../config/api";

// Reference HTML pages can load this script from the running Next.js server.
export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Content-Type", "application/javascript; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.status(200).send(`document.querySelectorAll('img[data-store-src]').forEach(function (image) {
    image.src = ${JSON.stringify(STORE_URL)} + image.getAttribute('data-store-src');
  });`);
}
