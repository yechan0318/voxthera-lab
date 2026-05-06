export const apiConfig = {
  coreApiBaseUrl:
    import.meta.env.VITE_CORE_API_BASE_URL?.toString() ||
    import.meta.env.VITE_API_BASE_URL?.toString() ||
    "http://127.0.0.1:8000",
  audioApiBaseUrl:
    import.meta.env.VITE_AUDIO_API_BASE_URL?.toString() ||
    "http://127.0.0.1:8001",
};
