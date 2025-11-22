import { Storage, File } from "@google-cloud/storage";
import { iStorage, Range, MetaHandler } from "./iStorage";
import * as path from "path";
import { Readable } from "stream";
import logger from "../../utils/src/logger";
import { Exception } from "../../utils/src/exception";
import { mimeType } from "../../utils/src/fileUtils";

export interface GCPConfig {
  bucket: string;
  type?: "file";
  keyFilename?: string;
}

export class GCPStorage implements iStorage {
  private bucket: string;
  private storage: Storage;

  constructor(config: GCPConfig) {
    if (config?.type === "file" && config.keyFilename) {
      this.storage = new Storage({ keyFilename: config.keyFilename });
    } else {
      this.storage = new Storage();
    }

    this.bucket = config.bucket;
  }

  public async add(
    file: string,
    folder: string,
    newName?: string
  ): Promise<string> {
    const filename = newName ?? path.basename(file);

    const destination = `${folder}/${filename}`;

    try {
      await this.storage.bucket(this.bucket).upload(file, {
        destination,
        metadata: { contentType: mimeType(file) },
      });

      return destination;
    } catch (err) {
      throw new Exception("GCSStorage.add error", err, file, folder);
    }
  }

  public async put(
    stream: Readable,
    mimeType: string,
    folder: string,
    filename: string
  ): Promise<string> {
    const destination = `${folder}/${filename}`;
    const file = this.storage.bucket(this.bucket).file(destination);

    try {
      const buffer = await this.streamToBuffer(stream);

      const writeStream = file.createWriteStream({
        metadata: { contentType: mimeType },
      });

      return await new Promise<string>((resolve, reject) => {
        writeStream.on("finish", () => resolve(destination));
        writeStream.on("error", (err) =>
          reject(new Exception("GCSStorage.put upload error", err))
        );

        writeStream.end(buffer);
      });
    } catch (err) {
      throw new Exception("GCSStorage.put error", err, folder, filename);
    }
  }

  private async streamToBuffer(stream: Readable): Promise<Buffer> {
    const chunks: Buffer[] = [];
    return await new Promise<Buffer>((resolve, reject) => {
      stream.on("data", (d) => chunks.push(d));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
      stream.on("error", reject);
    });
  }

  public async get(
    filepath: string,
    range?: Range | null,
    handleMeta?: MetaHandler | null
  ): Promise<Readable | null> {
    logger.info("GCSStorage get", filepath, range);

    const file: File = this.storage.bucket(this.bucket).file(filepath);

    const [exists] = await file.exists();
    if (!exists) return null;

    try {
      const options =
        range && range.start != null
          ? {
              start: range.start,
              end: range.end ?? undefined,
            }
          : {};

      const readStream = file.createReadStream(options);

      readStream.on("response", (res) => {
        if (handleMeta) {
          handleMeta(
            res.headers["content-type"] ?? "",
            Number(res.headers["content-length"] ?? 0)
          );
        }
      });

      return readStream;
    } catch (err) {
      throw new Exception("GCSStorage.get error", err, filepath);
    }
  }

  public async delete(filepath: string): Promise<boolean> {
    try {
      await this.storage.bucket(this.bucket).file(filepath).delete();
      return true;
    } catch (err: any) {
      if (err?.code === 404) return false;
      throw new Exception("GCSStorage.delete error", err, filepath);
    }
  }

  public async deleteFolder(folder: string): Promise<boolean> {
    try {
      await this.storage.bucket(this.bucket).deleteFiles({
        prefix: `${folder}/`,
      });
      return true;
    } catch (err) {
      throw new Exception("GCSStorage.deleteFolder error", err, folder);
    }
  }

  public async listFolder(folder: string): Promise<string[]> {
    const [files] = await this.storage.bucket(this.bucket).getFiles({
      prefix: `${folder}/`,
    });

    return files.map((f) => path.basename(f.name));
  }

  public async fileExists(filepath: string): Promise<boolean> {
    const file = this.storage.bucket(this.bucket).file(filepath);
    const [exists] = await file.exists();
    return exists;
  }
}

// import { Storage } from "@google-cloud/storage";
// import { iStorage, Range, MetaHandler } from "./iStorage";
// import * as path from "path";
// import * as fs from 'fs';
// import { Readable } from "stream";
// import logger from "../../utils/src/logger";
// import { Exception } from "../../utils/src/exception";
// import { mimeType } from "../../utils/src/fileUtils";

// export class GCPStorage implements iStorage {
//   private bucket: string = null;
//   private storage: Storage;

//   constructor(config) {
//     if(config?.type == "file"){
//       this.storage = new Storage({ keyFilename: config.keyFilename}); 
//     }else{
//       this.storage = new Storage(); 
//     }
//     this.bucket = config['bucket'];;
//     // this.logger = Logger.getInstance(this, null);
//   }

//   public async add(
//     file :string,
//     folder: string,
//     newName?: string
//   ): Promise<string> {

//     const promise = new Promise<string>(async (resolve, reject) => {
//       const filename = newName ?? path.basename(file)


//       const fileOptions = {
//         destination: `${folder}/${filename}`,
//         metadata: {
//           contentType: mimeType(file),
//         },
//       } as any;

//       try {
//         await this.storage.bucket(this.bucket).upload(file, fileOptions);
//         resolve(fileOptions.destination);
//       } catch (err) {
//         reject(new Exception("GCSStorage.add error", err, file, folder));
//       }
//     });

//     return await promise;
//   }

//   public async put(
//     stream: Readable,
//     mimeType: string,
//     folder: string,
//     filename: string
//   ): Promise<string> {

//     const promise = new Promise<string>(async (resolve, reject) => {
//       const fileOptions = {
//         destination: `${folder}/${filename}`,
//         metadata: {
//           contentType: mimeType,
//         },
//       };
//       const streamToBuffer = async (stream) => {
//         const chunks = [];
//         return new Promise((resolve, reject) => {
//           stream.on('data', (chunk) => chunks.push(chunk));
//           stream.on('end', () => resolve(Buffer.concat(chunks)));
//           stream.on('error', reject);
//         });
//       };
//       const bufferData = await streamToBuffer(stream);

//       try {
//       const file =  await this.storage
//           .bucket(this.bucket)
//           .file(fileOptions.destination)
//           const writeStream = file.createWriteStream();
//           // Handle the 'finish' event to know when the upload is complete
//             writeStream.on('finish', () => {
//               logger.info('File upload complete!');
//               resolve(fileOptions.destination);
//               // Perform any additional actions after the upload is complete
//             });

//             // Handle the 'error' event to catch any errors during the upload
//             writeStream.on('error', (err) => {
//               reject(
//                 new Exception(
//                   "Error during file upload:",
//                   err,
//                   folder,
//                   filename,
//                   mimeType
//                 )
//               );
//             });
//           // Write the buffer data to the stream
//         writeStream.end(bufferData);
       
//       } catch (err) {
//         reject(
//           new Exception(
//             "GCSStorage.put error",
//             err,
//             folder,
//             filename,
//             mimeType
//           )
//         );
//       }
//     });

//     return await promise;
//   }

//   public async get(
//     filepath: string,
//     range: Range = null,
//     handleMeta: MetaHandler = null
//   ): Promise<Readable | null> {
//     logger.info("GCSStorage", "get", filepath, range);
 
//      const promise = new Promise<Readable | null>(async (resolve, reject) => {
//       const fileIns = await this.storage.bucket(this.bucket).file(filepath);
//       const [exists] = await fileIns.exists();
//       if (exists) {
//         // File exists, proceed with getting the file
//         const [file] = await fileIns.get() as any;
//         // Process fileData as needed
//         logger.info('GCSStorage File exists:', file);
//         const params = {
//           start: range ? range.start : undefined,
//           end: range ? range.end : undefined,
//         };
//         const readStream = file.createReadStream(params);

//         readStream
//           .on("response", (response) => {
//             logger.info("GCSStorage", "get response", response.headers);
//             handleMeta &&
//               handleMeta(response.headers["content-type"], file.metadata.size);
//           })
//           .on("end", () => {
//             logger.info("GCSStorage", "get end");
//           })
//           .on("error", (err) => {
//             reject(new Exception("GCSStorage.get error", err));
//           });
  
//         resolve(readStream);
//       } else {
//         // File does not exist
//         reject(new Exception("GCSStorage.get error", filepath));

//       }
      
//     });
  
//       return await promise;
//   }

//   public async delete(filepath: string): Promise<boolean> {
//     const promise = new Promise<boolean>(async (resolve, reject) => {
//       try {
//         await this.storage.bucket(this.bucket).file(filepath).delete();
//         resolve(true);
//       } catch (err) {
//         reject(new Exception("GCSStorage.delete error", err, filepath));
//       }
//     });

//     return await promise;
//   }

//   public async deleteFolder(folder: string): Promise<boolean> {

//     const promise = new Promise<boolean>(async (resolve, reject) => {
//       try {
//         await this.storage.bucket(this.bucket).deleteFiles({
//           prefix: `${folder}/`,
//         });
//         resolve(true);
//       } catch (err) {
//         reject(new Exception("GCSStorage.deleteFolder error", err, folder));
//       }
//     });

//     return await promise;
//   }

//   async listFolder(folder: string) {
//     logger.info("GCSStorage", "listFolder", folder);

//     const [files] = await this.storage.bucket(this.bucket).getFiles({
//       prefix: `${folder}/`,
//     });

//     const names = files.map((file) => {
//       return path.basename(file.name);
//     });

//     logger.info("GCSStorage", "listFolder", folder, names);
//     return names;
//   }

//   async fileExists(filepath: string) {

//     const [files] = await this.storage.bucket(this.bucket).getFiles({
//       prefix: filepath,
//       maxResults: 1,
//     });

//     logger.info("GCSStorage", "fileExists", filepath, files.length);
//     return files.length > 0;
//   }
// }
