import Busboy from "busboy";
import { BadRequestException, PayloadTooLargeException } from "@nestjs/common";
import { IncomingMessage } from "node:http";

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;

// Reads one image from a multipart/form-data request (field "avatar").
export function parseAvatar(request: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const parser = Busboy({
      headers: request.headers,
      limits: { fileSize: MAX_AVATAR_SIZE, files: 1 },
    });

    let avatar: Buffer | null = null;
    let tooLarge = false;

    parser.on("file", (fieldName, stream) => {
      if (fieldName !== "avatar") {
        stream.resume();
        return;
      }

      const chunks: Buffer[] = [];
      stream.on("data", (chunk: Buffer) => chunks.push(chunk));
      stream.on("limit", () => (tooLarge = true));
      stream.on("end", () => (avatar = Buffer.concat(chunks)));
    });

    parser.on("error", reject);

    parser.on("finish", () => {
      if (tooLarge)
        return reject(new PayloadTooLargeException("Avatar must be 2 MB or smaller"));
      if (!avatar?.length)
        return reject(new BadRequestException("Avatar image is required"));
      resolve(avatar);
    });

    request.pipe(parser);
  });
}
