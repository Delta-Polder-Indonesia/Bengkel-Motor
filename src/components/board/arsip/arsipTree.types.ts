export interface ArchiveTreeFile {
  id: string;
  type: "file";
  name: string;
  date: string;
  weekday: string;
  count: number;
}

export interface ArchiveTreeFolder {
  id: string;
  type: "folder";
  name: string;
  children: ArchiveTreeNode[];
}

export type ArchiveTreeNode = ArchiveTreeFolder | ArchiveTreeFile;

export function isArchiveTreeFolder(node: ArchiveTreeNode): node is ArchiveTreeFolder {
  return node.type === "folder";
}
