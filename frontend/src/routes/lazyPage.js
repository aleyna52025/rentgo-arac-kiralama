export const page = (loader, exportName = 'default') => async () => ({ Component: (await loader())[exportName] })
