import type { RefObject } from "react";
type UserRef<T> = ((instance: T | null) => void) | RefObject<T | null> | null | undefined;
export declare const useComposedRef: <T extends HTMLElement>(libRef: RefObject<T | null>, userRef: UserRef<T>) => (instance: T | null) => void;
export default useComposedRef;
//# sourceMappingURL=use-composed-ref.d.ts.map