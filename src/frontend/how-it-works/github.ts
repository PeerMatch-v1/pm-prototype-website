/** Links to this project on GitHub. */
export const REPOSITORY = "https://github.com/PeerMatch-v1/pm-prototype-website";

/** A file on the main branch. */
export const fileUrl = (path: string) => `${REPOSITORY}/blob/main/${path}`;

/** A folder on the main branch. */
export const folderUrl = (path: string) => `${REPOSITORY}/tree/main/${path}`;
