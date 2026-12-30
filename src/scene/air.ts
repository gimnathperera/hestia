import type { Nave } from './nave';

/** The hall now on screen, for anything that wants to stir it. Null when only the still picture is shown. */
export const air: { nave: Nave | null; /** settles once the live hall wears its latest picture */ shown?: Promise<unknown> } = { nave: null };
