import { useEffect, useRef, useState } from 'react';
import { isFieldOnPage, WorkingField } from '../constants';

interface Params {
  workingFields: WorkingField[] | null;
  setWorkingFields: React.Dispatch<React.SetStateAction<WorkingField[] | null>>;
  setSelectedIds: React.Dispatch<React.SetStateAction<Set<string>>>;
  originalWorkingFieldsRef: React.RefObject<WorkingField[] | null>;
  isEditable: boolean;
  submitting: boolean;
  currentPageNumber: number | undefined;
}

export const useUndoRedo = ({ workingFields, setWorkingFields, setSelectedIds, originalWorkingFieldsRef, isEditable, submitting, currentPageNumber }: Params) => {
  const [undoStacks, setUndoStacks] = useState<Record<number, WorkingField[][]>>({});
  const [redoStacks, setRedoStacks] = useState<Record<number, WorkingField[][]>>({});
  const undoRedoInProgressRef = useRef(false);
  const undoDebounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const undoStacksRef = useRef(undoStacks);
  undoStacksRef.current = undoStacks;

  const restorePageSnapshot = (pageNumber: number, snapshot: WorkingField[]) => {
    setWorkingFields((prev) => [...(prev || []).filter((field) => !isFieldOnPage(field, pageNumber)), ...snapshot.map((field) => ({ ...field }))]);
    setSelectedIds(new Set());
  };

  const handleUndo = () => {
    const pageNumber = currentPageNumber;
    if (!pageNumber) return;
    const stack = undoStacks[pageNumber] || [];
    if (stack.length <= 1) return;
    undoRedoInProgressRef.current = true;
    const undone = stack[stack.length - 1];
    const target = stack[stack.length - 2];
    setUndoStacks((prev) => ({ ...prev, [pageNumber]: stack.slice(0, -1) }));
    setRedoStacks((prev) => ({ ...prev, [pageNumber]: [...(prev[pageNumber] || []), undone] }));
    restorePageSnapshot(pageNumber, target);
    setTimeout(() => {
      undoRedoInProgressRef.current = false;
    }, 0);
  };

  const handleRedo = () => {
    const pageNumber = currentPageNumber;
    if (!pageNumber) return;
    const stack = redoStacks[pageNumber] || [];
    if (stack.length === 0) return;
    undoRedoInProgressRef.current = true;
    const target = stack[stack.length - 1];
    setRedoStacks((prev) => ({ ...prev, [pageNumber]: stack.slice(0, -1) }));
    setUndoStacks((prev) => ({ ...prev, [pageNumber]: [...(prev[pageNumber] || []), target] }));
    restorePageSnapshot(pageNumber, target);
    setTimeout(() => {
      undoRedoInProgressRef.current = false;
    }, 0);
  };

  useEffect(() => {
    if (!isEditable || workingFields === null || undoRedoInProgressRef.current) return;
    const fields = workingFields;
    clearTimeout(undoDebounceRef.current);
    undoDebounceRef.current = setTimeout(() => {
      // Union with pages already tracked in undoStacks — handleDeleteField splices a 'added' row out
      // entirely rather than marking it removed, so deleting a page's last field would otherwise drop
      // that page out of this set and never record its now-empty state, leaving its history stuck.
      const pageNumbers = new Set([...fields.map((field) => field.pageNumber).filter((pageNumber) => pageNumber > 0), ...Object.keys(undoStacksRef.current).map(Number)]);
      setUndoStacks((prev) => {
        const next = { ...prev };
        pageNumbers.forEach((pageNumber) => {
          const snapshot = fields.filter((field) => isFieldOnPage(field, pageNumber));
          const stack = next[pageNumber] || [(originalWorkingFieldsRef.current || []).filter((field) => isFieldOnPage(field, pageNumber))];
          const last = stack[stack.length - 1];
          next[pageNumber] = last && JSON.stringify(last) === JSON.stringify(snapshot) ? stack : [...stack, snapshot];
        });
        return next;
      });
      setRedoStacks((prev) => {
        const next = { ...prev };
        pageNumbers.forEach((pageNumber) => {
          if (next[pageNumber]?.length) next[pageNumber] = [];
        });
        return next;
      });
    }, 300);
    return () => clearTimeout(undoDebounceRef.current);
  }, [workingFields, isEditable]);

  useEffect(() => {
    if (!isEditable || submitting) return;
    const handleKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (!(keyboardEvent.ctrlKey || keyboardEvent.metaKey)) return;
      if (keyboardEvent.key === 'z' && !keyboardEvent.shiftKey) {
        keyboardEvent.preventDefault();
        handleUndo();
      } else if (keyboardEvent.key === 'y' || (keyboardEvent.shiftKey && keyboardEvent.key === 'Z')) {
        keyboardEvent.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const canUndo = (undoStacks[currentPageNumber ?? -1]?.length ?? 0) > 1;
  const canRedo = (redoStacks[currentPageNumber ?? -1]?.length ?? 0) > 0;

  return { handleUndo, handleRedo, canUndo, canRedo };
};
