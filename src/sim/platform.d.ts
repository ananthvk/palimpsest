// The only two things the simulation takes from whatever it runs in. Browsers, workers, Node and other servers have both.
declare function structuredClone<T>(value: T): T;
declare function atob(data: string): string;
