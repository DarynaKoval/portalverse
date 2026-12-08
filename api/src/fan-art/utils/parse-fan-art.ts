import Busboy from "busboy";
import { BadRequestException, PayloadTooLargeException } from "@nestjs/common";
import { IncomingMessage } from "node:http";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

interface ParsedFanArt {
  name: string;
  art: Buffer;
}

export function parseFanArt(request: IncomingMessage): Promise<ParsedFanArt> {
  return new Promise((resolve, reject) => {
    const parser = Busboy({
      headers: request.headers,
      limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
        fields: 1,
      },
    });

    let name = "";
    let art: Buffer | null = null;
    let fileTooLarge = false;

    parser.on("field", (fieldName, value) => {
      if (fieldName === "name") {
        name = value;
      }
    });

    parser.on("file", (fieldName, stream, info) => {
      if (fieldName !== "art") {
        stream.resume();
        return;
      }

      const chunks: Buffer[] = [];

      stream.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
      });

      stream.on("limit", () => {
        fileTooLarge = true;
      });

      stream.on("end", () => {
        art = Buffer.concat(chunks);
      });
    });

    parser.on("filesLimit", () => {
      reject(new BadRequestException("Only one image is allowed"));
    });

    parser.on("error", reject);

    parser.on("finish", () => {
      if (fileTooLarge) {
        return reject(new PayloadTooLargeException("Image is too large"));
      }

      if (!name || !art?.length) {
        return reject(new BadRequestException("Name and image are required"));
      }

      resolve({ name, art });
    });

    request.pipe(parser);
  });
}
