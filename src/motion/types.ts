export interface SceneHandle { el: Element; beatCount: number; goTo(beat:number, opts?:{instant?:boolean}):void; finalState():void; seek?(t:number):void; duration?():number; destroy?():void }
export interface SlideDef { id:string; title:string; surface:'dark'|'light'|'gradient'; archetype:string; notes:string; chrome?:boolean; mount(container:HTMLElement): SceneHandle }

/** Optional, proposed by SHELL for record.ts: timeline time (s) at the end of each beat. */
export interface SceneTimes { beatTimes?(): number[] }

// Extensions owned by src/motion. The two interfaces above are the shared contract and stay unchanged.
export type Surface = SlideDef['surface'];
export type Role = 'trusted' | 'agent' | 'untrusted' | 'payload' | 'blocked' | 'idle';
export type EvidenceKind = 'MEASURED' | 'SURVEY' | 'VENDOR-REPORTED' | 'REPORTED';
export interface Pt { x: number; y: number }

/** One presenter click. `build` adds tweens to the scene timeline starting at `t0` (seconds). */
export interface Beat { id?: string; caption?: string; build(tl: gsap.core.Timeline, t0: number): void }

/**
 * Optional SceneHandle extensions routed by the shell. `keys` maps a KeyboardEvent.key (lower case)
 * to a slide-local action; the shell calls it only for the current slide in the audience window.
 * `variant` names the active alternative (e.g. a defence ending) so the presenter can show it.
 */
export interface SceneKeys { keys?: Record<string, () => void>; variant?(): string | undefined }
/** Optional SlideDef extension: named variants, each selectable with ?defence=<name>. */
export interface SlideVariants { defences?: string[] }
