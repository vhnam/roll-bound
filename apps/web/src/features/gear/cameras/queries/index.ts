// The HTTP calls and the cache writes stay inside: the rest of the feature reads
// through the queries and writes through the mutations, so the cached list always
// follows the api.
export type { Camera, CreateCameraBody } from './cameras.apis';
export { cameraKeys } from './cameras.keys';
export { cameraQuery, camerasQuery } from './cameras.queries';
export {
  useCameraWrites,
  useCreateCameraMutation,
  useDeleteCameraMutation,
  useUpdateCameraMutation,
} from './cameras.mutations';
