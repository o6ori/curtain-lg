/** Parts of the app that are no page of their own, but large, and not needed for the first picture. */
import { createContinueWatchingRoute } from "./routeChunkDescriptors.js";

const load = (part) => Promise.resolve(part.__nuvioChunkedRoute ? part.load() : part);

export const loadContinueWatching = () => load(createContinueWatchingRoute());
