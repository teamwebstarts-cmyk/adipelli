import { Readable } from 'stream';

export type Range = {
  start: number,
  end?: number | null
};

export type MetaHandler = (contentType: string, contentSize: number) => void;

export interface iStorage {
  /**
   * add @file to @folder and return the full path of saved file
   * @keep_name_same: if false, generates UUID-based name for the file
   * return @path of saved file
   */
    add(file:string, folder: string, newName?: string): Promise<string>;
  /**
   * pipe a @stream with @mimetype to a specific @folder/@file in storage
   * @return the filepath of saved stream
   */
    put(stream: Readable, mimetype: string, folder: string, file: string): Promise<string>;

  /*
   * get a specific @filepath (folder/file) as a stream
   * range: string in format of HTTP range header to specify byte-range to be
   * streamed. Optional, defaulting to full range
   * handleMeta: function pointer to process header information if fetching using Http
   * resolves as a stream or undefined if not found
   */
    get(filepath: string): Promise<Readable | null>;
    get(filepath: string, range: Range, handleMeta: MetaHandler): Promise<Readable | null>;

  /**
   * delete @filepath (folder/file) in the stream if there.
   * resolves to true;
   * resolves to false when not found
   */
    delete(filepath: string): Promise<boolean>;

    /**
   * delete the folder in the stream if there.
   * resolves to true;
   * resolves to false when not found
   */
    deleteFolder(folder: string): Promise<boolean>;

    /**
     * list files in a folder
     */
    listFolder(folder: string): Promise<Array<string>>;

    /**
   * check if file exists
   * resolves to true only if it exists and is a file
   */
    fileExists(filepath: string): Promise<boolean>;
}
