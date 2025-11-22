import { iStorage, Range, MetaHandler } from "./iStorage";
import { Readable } from "stream";
import { rootPath } from "../../utils/src/config";
import { mkdirp } from "mkdirp";
import * as fs from "fs";
import * as path from "path";
import logger from "../../utils/src/logger";
import { Exception } from "../../utils/src/exception";
import { mimeType } from "../../utils/src/fileUtils";

const DIR_MODE = 0o775; // octal number for permissions

export class FileSystemStorage implements iStorage {
  private rootPath: string;

  constructor(fileSystemConfig: { path: string }) {
    if (!fileSystemConfig || !fileSystemConfig.path) {
      throw new Exception("Invalid file system configuration", fileSystemConfig);
    }

    const storagePath = fileSystemConfig.path;
    this.rootPath = path.isAbsolute(storagePath)
      ? storagePath
      : rootPath(storagePath);

    if (!fs.existsSync(this.rootPath)) {
      mkdirp.sync(this.rootPath, DIR_MODE);
      logger.info("Created storage root path:", this.rootPath);
    }
  }

  public async add(file: string, folder: string, newName?: string): Promise<string> {
    try {
      await this.mkdir(folder);
      const filename = newName ?? path.basename(file);
      const key = `${folder}/${filename}`;
      const absPath = this.absolutePath(folder, filename);

      if (!fs.existsSync(file)) {
        throw new Exception("File does not exist", file);
      }

      await fs.promises.copyFile(file, absPath);
      return key;
    } catch (e: any) {
      throw new Exception("Adding file to folder failed", e.message, file, folder);
    }
  }

  public async put(stream: Readable, mime: string, folder: string, filename: string): Promise<string> {
    await this.mkdir(folder);
    const key = `${folder}/${filename}`;
    const absPath = this.absolutePath(folder, filename);

    return new Promise((resolve, reject) => {
      const ostream = fs.createWriteStream(absPath);
      stream.on("error", (err) => reject(err));
      ostream.on("error", (err) => reject(err));
      ostream.on("finish", () => resolve(key));
      stream.pipe(ostream);
    });
  }

  public async get(
    filepath: string,
    range?: Range,
    handleMeta?: MetaHandler
  ): Promise<Readable | null> {
    const absPath = this.absolutePath(filepath);
    if (!fs.existsSync(absPath)) {
      logger.info(`File not found: ${absPath}`);
      return null;
    }

    const stat = await fs.promises.stat(absPath);

    const options: { start?: number; end?: number } = {};
    if (range) {
      options.start = range.start;
      options.end = range.end ?? undefined; // convert null to undefined
    }


    const istream = fs.createReadStream(absPath, options);
    handleMeta?.(mimeType(absPath) ?? "application/octet-stream", stat.size);

    istream.on("error", (err) => {
      logger.error(`Error reading stream: ${err.message}`);
      istream.destroy();
    });

    return istream;
  }


  public async delete(filepath: string): Promise<boolean> {
    const absPath = this.absolutePath(filepath);
    if (!fs.existsSync(absPath)) return false;

    await fs.promises.unlink(absPath);
    logger.debug("Deleted file:", absPath);
    return true;
  }

  public async deleteFolder(folder: string): Promise<boolean> {
    const absPath = this.absolutePath(folder);
    if (!fs.existsSync(absPath)) return false;

    await fs.promises.rm(absPath, { recursive: true, force: true });
    logger.debug("Deleted folder:", absPath);
    return true;
  }

  public async listFolder(folder: string): Promise<string[]> {
    const absPath = this.absolutePath(folder);
    const entries = await fs.promises.readdir(absPath, { withFileTypes: true });
    const files = entries.filter((e) => e.isFile()).map((e) => e.name);
    logger.debug("Listed folder:", folder, files);
    return files;
  }

  public async fileExists(filepath: string): Promise<boolean> {
    const absPath = this.absolutePath(filepath);
    return fs.existsSync(absPath);
  }

  public async mkdir(folder: string): Promise<string> {
    const absPath = this.absolutePath(folder);
    await mkdirp(absPath, DIR_MODE);
    logger.info("Ensured folder exists:", absPath);
    return absPath;
  }

  private absolutePath(...paths: string[]): string {
    return path.join(this.rootPath, ...paths);
  }
}

// import { iStorage, Range, MetaHandler } from "./iStorage";
// import { Readable } from 'stream';
// import { rootPath } from "../../utils/src/config";
// import { mkdirp } from "mkdirp";
// import * as fs from 'fs';
// import * as path from 'path';
// import logger from "../../utils/src/logger";
// import { Exception } from "../../utils/src/exception";
// import { mimeType } from "../../utils/src/fileUtils";

// const DIR_MODE = '0775';

// export class FileSystemStorage implements iStorage {
//   private rootPath: string = null;

//   constructor(fileSystemConfig) {
//     if (fileSystemConfig == undefined || fileSystemConfig['path'] == undefined) {
//       throw new Exception("Invalid file system configuration", fileSystemConfig)
//     }

//     const storagePath = fileSystemConfig['path'];

//     console.log("storage path", storagePath);
                    
//     // this.rootPath = path.isAbsolute(storagePath)? storagePath: ''
//     this.rootPath = path.isAbsolute(storagePath)? storagePath: rootPath(storagePath);

//     // this.logger = logger.getInstance(this, this.rootPath, fileSystemConfig);

//     if (!fs.existsSync(this.rootPath)) {
//       mkdirp.sync(this.rootPath, DIR_MODE);
//       logger.info("mkdirp", this.rootPath);
//     }
//   }

//   public async add(file: string, folder: string, newName?: string): Promise<string> {
//     try {
//       console.log("folder", folder);
//       await this.mkdir(folder);  // Ensure the folder exists
  
//       const filename = newName ?? path.basename(file);  // If no newName is provided, use the original file name
//       console.log("filename", filename);
  
//       const key = `${folder}/${filename}`;  // Construct key with folder and filename
//       const absPath = this.absolutePath(folder, filename);  // Full destination path
  
//       console.log("abspath", absPath);


//       if (fs.existsSync(file)) {
//         await fs.promises.copyFile(file, absPath); 
//         return key;
//       } else {
//         throw new Exception('File does not exist');
//       }
  
//     } catch (e) {
//       throw new Exception("Adding file to folder: " + e.message);
//     }
//   }
  
//   /**
//    * pipe istream to a file (folder/filename) in storage
//    */
//   public async put(istream: Readable, mimeType: string, folder: string,
//                    filename: string): Promise<string> {
//     await this.mkdir(folder);

//     const key = `${folder}/${filename}`
//     const absPath = this.absolutePath(folder, filename);

//     const promise = new Promise<string>((resolve, reject) => {
//       let ostream = fs.createWriteStream(absPath);
//       istream.on("end", () => resolve(key));
//       ostream.on("error", err => reject(err));
//       istream.pipe(ostream);
//     });

//     return await promise;
//   }

//   /**
//    * get contents of @filepath in storage as a stream
//    * resolves to stream or null if not found
//    */
//   public async get(filepath: string, range: Range = null, handleMeta: MetaHandler = null): Promise<Readable | null> {
//     const file_path = this.absolutePath(filepath);
//     console.log("file path", file_path)
//     if (!fs.existsSync(file_path)) {
//       logger.info(`get(${file_path}) does not exist`, file_path);
//       return null;
//     }
  
//     const stat = await fs.promises.stat(file_path);
//     const options = range;  // can use range: { begin/end } as is in options
//     const istream = fs.createReadStream(file_path, options);
  
//     // Log information and call meta handler
//     logger.info(`get(${file_path})`, stat.size, file_path, options);
//     handleMeta && handleMeta(mimeType(file_path) as string, stat.size);
  
//     // Ensure that the stream is closed after use
//     istream.on('error', (err) => {
//       logger.error(`Error reading stream: ${err.message}`);
//       istream.close();
//     });
  
//     istream.on('end', () => {
//       istream.close();  // Close the stream when done
//     });
  
//     return istream;
//   }
  

//   public async delete(filepath: string): Promise<boolean> {
//     const fsp = fs.promises;

//     try {
//       const file_path = this.absolutePath(filepath);
//       if (!fs.existsSync(file_path)) {
//         logger.info("delete: file does not exist", file_path, ...arguments);
//         return false;
//       }

//       await fsp.unlink(file_path);
//       logger.debug("deleted", filepath);
//       return true;
//     } catch(e) {
//       throw new Exception(`deleting ${filepath}`, e);
//     }
//   }

//   public async deleteFolder(folder_path: string): Promise<boolean> {
//     const fsp = fs.promises;
  
//     try {
//       if (!fs.existsSync(folder_path)) {
//         logger.info("deleteFolder: folder does not exist", folder_path);
//         return false;
//       }
  
//       // Use fs.promises.rm instead of fs.promises.rmdir
//       await fsp.rm(folder_path, { recursive: true, force: true });
//       logger.debug("deleted folder", folder_path);
//       return true;
//     } catch(e) {
//       throw new Exception(`deleting folder ${folder_path}`, e);
//     }
//   }

//   async listFolder(folder: string) {
//     const fsp = fs.promises;

//     try {
//       const folder_path = this.absolutePath(folder);
//       const entries = await fsp.readdir(folder_path, { withFileTypes: true });
//       const filenames = entries.filter(e => e.isFile()).map(e => e.name);
//       logger.debug("listed folder", folder, filenames);
//       return filenames;
//     } catch(e) {
//       throw new Exception(`listing folder ${folder}`, e);
//     }
//   }

//   async fileExists(filepath: string) {
//     const file_path = this.absolutePath(filepath);
//     return fs.existsSync(file_path);  // TODO: replace with fs.promises.stat()
//   }

//   public async mkdir(folder: string) {
//     try {
//       const created = await mkdirp(this.absolutePath(folder), DIR_MODE);
//       console.log("absolute path", this.absolutePath(folder))
//       if (created)
//         logger.info("mkdirp", created, "for", folder);
//       return created;
//     } catch(e) {
//       throw new Exception("mkdirp", e, folder);
//     }
//   }

//   private absolutePath(...paths: string[]): string {
//     console.log("rootPath", this.rootPath)
//     return path.join(this.rootPath, ...paths);
//   }
// }
