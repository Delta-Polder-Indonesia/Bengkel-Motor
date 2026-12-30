import { useState } from "react";
import { ChevronRightIcon, DocumentIcon, FolderIcon } from "../../icons";
import {
  isArchiveTreeFolder,
  type ArchiveTreeFile,
  type ArchiveTreeFolder,
  type ArchiveTreeNode,
} from "./arsipTree.types";
import styles from "./ArsipTree.module.css";

interface ArchiveTreeCallbacks {
  selectedId: string | null;
  onSelectFolder: (node: ArchiveTreeFolder) => void;
  onSelectFile: (node: ArchiveTreeFile) => void;
}

interface ArchiveTreeProps extends ArchiveTreeCallbacks {
  nodes: ArchiveTreeNode[];
}

interface FolderNodeProps extends ArchiveTreeCallbacks {
  node: ArchiveTreeFolder;
}

interface FileNodeProps {
  node: ArchiveTreeFile;
  selectedId: string | null;
  onSelectFile: (node: ArchiveTreeFile) => void;
}

function ArchiveTreeFileNode({ node, selectedId, onSelectFile }: FileNodeProps) {
  const selected = selectedId === node.id;
  return (
    <li>
      <button
        type="button"
        className={`${styles.row} ${styles.fileRow} ${selected ? styles.active : ""}`}
        aria-pressed={selected}
        aria-label={`Lihat arsip ${node.weekday}, ${node.date}`}
        title={`${node.name} ${node.weekday}, ${node.date} (${node.count} arsip)`}
        onClick={() => onSelectFile(node)}
      >
        <DocumentIcon className={styles.nodeIcon} />
        <span className={styles.label}>{node.name}</span>
        <span className={styles.fileWeekday}>{node.weekday}</span>
        <span className={styles.fileCount}>{node.count}</span>
      </button>
    </li>
  );
}

function ArchiveTreeFolderNode({
  node,
  selectedId,
  onSelectFolder,
  onSelectFile,
}: FolderNodeProps) {
  const [expanded, setExpanded] = useState(true);
  const selected = selectedId === node.id;
  const childrenId = `${node.id}-children`;

  const toggleFolder = () => {
    setExpanded((current) => !current);
    onSelectFolder(node);
  };

  return (
    <li>
      <button
        type="button"
        className={`${styles.row} ${selected ? styles.active : ""}`}
        aria-expanded={expanded}
        aria-controls={childrenId}
        aria-pressed={selected}
        aria-label={`${expanded ? "Tutup" : "Buka"} folder ${node.name}`}
        title={node.name}
        onClick={toggleFolder}
      >
        <ChevronRightIcon
          className={`${styles.chevron} ${expanded ? styles.chevronExpanded : ""}`}
        />
        <FolderIcon className={styles.nodeIcon} />
        <span className={styles.label}>{node.name}</span>
      </button>
      <ul
        id={childrenId}
        className={`${styles.children} ${expanded ? "" : styles.collapsed}`}
        aria-hidden={!expanded}
        hidden={!expanded}
      >
        {expanded && (node.children.length === 0 ? (
          <li className={styles.empty}>Belum ada file harian</li>
        ) : node.children.map((child) =>
          isArchiveTreeFolder(child) ? (
            <ArchiveTreeFolderNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelectFolder={onSelectFolder}
              onSelectFile={onSelectFile}
            />
          ) : (
            <ArchiveTreeFileNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelectFile={onSelectFile}
            />
          ),
        ))}
      </ul>
    </li>
  );
}

/** Tree rekursif dengan row aktif dan folder yang dapat dibuka/ditutup. */
export function ArchiveTree({
  nodes,
  selectedId,
  onSelectFolder,
  onSelectFile,
}: ArchiveTreeProps) {
  return (
    <ul className={styles.root} aria-label="Navigasi arsip">
      {nodes.map((node) =>
        isArchiveTreeFolder(node) ? (
          <ArchiveTreeFolderNode
            key={node.id}
            node={node}
            selectedId={selectedId}
            onSelectFolder={onSelectFolder}
            onSelectFile={onSelectFile}
          />
        ) : (
          <ArchiveTreeFileNode
            key={node.id}
            node={node}
            selectedId={selectedId}
            onSelectFile={onSelectFile}
          />
        ),
      )}
    </ul>
  );
}
